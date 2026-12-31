import { ConflictException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import type {
  Decision,
  DecisionAction,
  DecisionAnswer,
  DecisionEdit,
  DecisionStart,
  DecisionStatus,
  DecisionSummary,
  DecisionText,
} from "@workspace/contracts";
import type { LanguageModel } from "ai";
import { and, asc, count, desc, eq, gt, inArray, sql } from "drizzle-orm";
import { CompanyData } from "./company-data.js";
import { auditLog, decision, scenario } from "./company-schema.js";
import type { Transaction } from "./database.js";
import { writeDraft } from "./draft.js";
import { measureOutcome } from "./outcome.js";
import { toScenario } from "./scenarios.js";

/** The AI model that writes first drafts, or undefined without one. */
export const DRAFT_MODEL = Symbol("DRAFT_MODEL");

const draftsPerDay = 20;

export type Person = { id: string; name: string };

/**
 * A decision goes from draft to proposed, and from there to approved or rejected. Each step also
 * adds a line to the audit log, in the same transaction, so that neither exists without the other.
 */
@Injectable()
export class Decisions {
  constructor(
    private readonly companyData: CompanyData,
    @Inject(DRAFT_MODEL) private readonly model: LanguageModel | undefined,
  ) {}

  list(organizationId: string): Promise<DecisionSummary[]> {
    return this.companyData.run(organizationId, async (tx) => {
      // shortcut: the last 100, add pages when a company has more.
      const rows = await tx
        .select()
        .from(decision)
        .innerJoin(scenario, eq(scenario.id, decision.scenarioId))
        .orderBy(desc(decision.updatedAt))
        .limit(100);
      return rows.map(({ decision: { id, title, status, updatedAt }, scenario }) => ({
        id,
        title,
        status,
        updatedAt: updatedAt.toISOString(),
        scenario: { name: scenario.name, baseline: scenario.baseline, result: scenario.result },
      }));
    });
  }

  show(organizationId: string, id: string): Promise<Decision> {
    return this.companyData.run(organizationId, async (tx) => {
      const found = await this.find(tx, id);
      const history = await tx
        .select()
        .from(auditLog)
        .where(eq(auditLog.decisionId, id))
        .orderBy(asc(auditLog.id));
      const { status, version, title, recommendation, assumptions, startedOn } = found.decision;
      const scenario = toScenario(found.scenario);
      return {
        id,
        status,
        version,
        title,
        recommendation,
        assumptions,
        scenario,
        startedOn,
        outcome: startedOn ? await measureOutcome(tx, scenario, startedOn) : null,
        history: history.map(({ id, at, userName, action, comment, content }) => ({
          id,
          at: at.toISOString(),
          userName,
          action,
          comment,
          content,
        })),
        canDraft: this.model !== undefined,
      };
    });
  }

  create(organizationId: string, person: Person, scenarioId: string) {
    return this.companyData.run(organizationId, async (tx) => {
      const [from] = await tx.select().from(scenario).where(eq(scenario.id, scenarioId));
      if (!from) throw new NotFoundException("This scenario no longer exists");
      const content: DecisionText = { title: from.name, recommendation: "", assumptions: "" };
      const [created] = await tx
        .insert(decision)
        .values({ organizationId, scenarioId, ...content })
        .returning({ id: decision.id });
      if (!created) throw new Error("The decision was not created");
      await this.log(tx, organizationId, created.id, person, "created", { content });
      return created;
    });
  }

  /** A rejected decision becomes a draft again. A proposed or approved one can no longer change. */
  edit(organizationId: string, person: Person, id: string, { version, ...content }: DecisionEdit) {
    return this.companyData.run(organizationId, async (tx) => {
      await this.move(tx, id, version, ["draft", "rejected"], { ...content, status: "draft" });
      await this.log(tx, organizationId, id, person, "edited", { content });
    });
  }

  propose(organizationId: string, person: Person, id: string, version: number) {
    return this.companyData.run(organizationId, async (tx) => {
      const { decision } = await this.find(tx, id);
      if (!decision.recommendation) {
        throw new ConflictException("Write and save a recommendation first");
      }
      await this.move(tx, id, version, ["draft"], { status: "proposed" });
      await this.log(tx, organizationId, id, person, "proposed");
    });
  }

  answer(
    organizationId: string,
    person: Person,
    id: string,
    { version, approved, comment }: DecisionAnswer,
  ) {
    return this.companyData.run(organizationId, async (tx) => {
      const status = approved ? "approved" : "rejected";
      await this.move(tx, id, version, ["proposed"], { status });
      await this.log(tx, organizationId, id, person, status, { comment: comment || undefined });
    });
  }

  /** Says when an approved change began, which can be corrected later. Its text stays as it was. */
  start(organizationId: string, person: Person, id: string, { version, startedOn }: DecisionStart) {
    return this.companyData.run(organizationId, async (tx) => {
      await this.move(tx, id, version, ["approved"], { status: "approved", startedOn });
      await this.log(tx, organizationId, id, person, "started", { comment: startedOn });
    });
  }

  /** Suggests a text and saves nothing: a person reads it, changes it and saves it. */
  async draft(organizationId: string, person: Person, id: string): Promise<DecisionText> {
    const { model } = this;
    if (!model) throw new NotFoundException("This Mizan has no AI model");
    const from = await this.companyData.run(organizationId, async (tx) => {
      const found = await this.find(tx, id);
      const today = and(
        eq(auditLog.action, "drafted"),
        gt(auditLog.at, sql`now() - interval '1 day'`),
      );
      const [asked] = await tx.select({ times: count() }).from(auditLog).where(today);
      if ((asked?.times ?? 0) >= draftsPerDay) {
        throw new ConflictException(
          `Your company can ask for ${draftsPerDay} AI drafts a day. Try again tomorrow.`,
        );
      }
      // Before asking, so that failed and simultaneous requests count too.
      await this.log(tx, organizationId, id, person, "drafted");
      return toScenario(found.scenario);
    });
    return writeDraft(model, from);
  }

  private async find(tx: Transaction, id: string) {
    const [found] = await tx
      .select()
      .from(decision)
      .innerJoin(scenario, eq(scenario.id, decision.scenarioId))
      .where(eq(decision.id, id));
    if (!found) throw new NotFoundException("This decision does not exist");
    return found;
  }

  /** Changes a decision only if it is still what the person saw. */
  private async move(
    tx: Transaction,
    id: string,
    version: number,
    from: DecisionStatus[],
    changes: Partial<DecisionText> & { status: DecisionStatus; startedOn?: string },
  ) {
    const moved = await tx
      .update(decision)
      .set({ ...changes, version: version + 1, updatedAt: sql`now()` })
      .where(
        and(eq(decision.id, id), eq(decision.version, version), inArray(decision.status, from)),
      )
      .returning({ id: decision.id });
    if (moved.length) return;
    await this.find(tx, id);
    throw new ConflictException("Someone changed this decision. Reload the page to see it.");
  }

  private log(
    tx: Transaction,
    organizationId: string,
    decisionId: string,
    { id: userId, name: userName }: Person,
    action: DecisionAction,
    more: { comment?: string; content?: DecisionText } = {},
  ) {
    return tx
      .insert(auditLog)
      .values({ organizationId, decisionId, userId, userName, action, ...more });
  }
}
