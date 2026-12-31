import { randomUUID } from "node:crypto";
import { ConflictException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import type { QueryRun, Question, Questions } from "@workspace/contracts";
import type { LanguageModel } from "ai";
import { and, count, desc, eq, gt, inArray, sql } from "drizzle-orm";
import { answerQuestion, type Runner } from "./analyst.js";
import { CompanyData } from "./company-data.js";
import { queryLog, question } from "./company-schema.js";
import type { Transaction } from "./database.js";
import { DRAFT_MODEL, type Person } from "./decisions.js";
import { demoId } from "./demo.js";
import { Overviews } from "./overview.js";
import { Queries } from "./queries.js";

const questionsPerDay = 30;
/** Visitors without an account share the same AI, so each of them gets less of it. */
const demoQuestionsPerDay = 8;
const shown = 20;

/** The queries an answer can be based on, always about this one company. */
export const runnerFor = (
  organizationId: string,
  queries: Queries,
  overviews: Overviews,
): Runner => ({
  metric: async (query) => ({
    kind: "metric",
    id: randomUUID(),
    query,
    result: await queries.run(organizationId, query),
  }),
  change: async (query) => {
    const found = await overviews.explain(organizationId, query);
    if (!found) throw new Error("The sales were deleted meanwhile");
    const { groups, ...result } = found;
    return {
      kind: "change",
      id: randomUUID(),
      query,
      result: {
        ...result,
        // The largest ones, which is what an answer can be about.
        groups: groups
          .slice(0, 12)
          .map(({ name, current, previous }) => ({ name, change: current - previous })),
      },
    };
  },
});

@Injectable()
export class QuestionLog {
  constructor(
    private readonly companyData: CompanyData,
    private readonly queries: Queries,
    private readonly overviews: Overviews,
    @Inject(DRAFT_MODEL) private readonly model: LanguageModel | undefined,
  ) {}

  get canAsk() {
    return Boolean(this.model);
  }

  list(organizationId: string): Promise<Questions> {
    return this.companyData.run(organizationId, async (tx) => {
      const rows = await tx.select().from(question).orderBy(desc(question.at)).limit(shown);
      const ids = rows.map(({ id }) => id);
      const runs = ids.length
        ? await tx
            .select()
            .from(queryLog)
            .where(inArray(queryLog.questionId, ids))
            .orderBy(queryLog.at)
        : [];
      return {
        canAsk: this.canAsk,
        left: await this.left(tx, organizationId),
        questions: rows.map(({ id, at, userName, text, status, answer }) => ({
          id,
          at: at.toISOString(),
          userName,
          text,
          status,
          answer,
          sources: runs
            .filter(({ questionId }) => questionId === id)
            .map(({ id, run }) => ({ ...run, id }) as QueryRun),
        })),
      };
    });
  }

  async ask(organizationId: string, person: Person, text: string): Promise<Question> {
    const { model } = this;
    if (!model) throw new NotFoundException("This Mizan has no AI model");
    const [days, choices] = await Promise.all([
      this.queries.days(organizationId),
      this.overviews.choices(organizationId),
    ]);
    if (!days) throw new ConflictException("Import sales first, then ask about them");

    const { asked, earlier } = await this.companyData.run(organizationId, async (tx) => {
      if ((await this.left(tx, organizationId)) <= 0) {
        throw new ConflictException(
          "Your company asked all its questions of today. Try again tomorrow.",
        );
      }
      const recent = await tx
        .select()
        .from(question)
        .where(
          and(
            eq(question.userId, person.id),
            eq(question.status, "answered"),
            gt(question.at, sql`now() - interval '1 hour'`),
          ),
        )
        .orderBy(desc(question.at))
        .limit(3);
      // Before asking, so that failed and simultaneous questions count too.
      const [asked] = await tx
        .insert(question)
        .values({ organizationId, userId: person.id, userName: person.name, text })
        .returning();
      if (!asked) throw new Error("The question was not saved");
      return { asked, earlier: recent.reverse() };
    });

    const { status, answer, sources } = await answerQuestion(
      model,
      text,
      {
        days,
        choices,
        earlier: earlier.map(({ text, answer }) => ({ text, answer: answer ?? "" })),
      },
      runnerFor(organizationId, this.queries, this.overviews),
    );

    await this.companyData.run(organizationId, async (tx) => {
      await tx.update(question).set({ status, answer }).where(eq(question.id, asked.id));
      if (sources.length) {
        await tx
          .insert(queryLog)
          .values(
            sources.map(({ id, ...run }) => ({ organizationId, id, questionId: asked.id, run })),
          );
      }
    });
    return {
      id: asked.id,
      at: asked.at.toISOString(),
      userName: person.name,
      text,
      status,
      answer,
      sources,
    };
  }

  private async left(tx: Transaction, organizationId: string) {
    const [today] = await tx
      .select({ times: count() })
      .from(question)
      .where(gt(question.at, sql`now() - interval '1 day'`));
    const most = organizationId.startsWith(demoId) ? demoQuestionsPerDay : questionsPerDay;
    return Math.max(0, most - (today?.times ?? 0));
  }
}
