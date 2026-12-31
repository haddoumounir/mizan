import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
} from "@nestjs/common";
import { MemberHasPermission, Session } from "@thallesp/nestjs-better-auth";
import {
  DecisionAnswer,
  DecisionEdit,
  DecisionProposal,
  DecisionStart,
  NewDecision,
  NewScenario,
} from "@workspace/contracts";
import { check } from "./check.js";
import { Decisions, type Person } from "./decisions.js";
import { Scenarios } from "./scenarios.js";

type Caller = { session: { activeOrganizationId: string }; user: Person };

/** The guard has checked that the caller still belongs to the session's company. */
@Controller("api")
export class DecisionsController {
  constructor(
    private readonly scenarios: Scenarios,
    private readonly decisions: Decisions,
  ) {}

  @Get("scenarios")
  @MemberHasPermission({ permissions: { data: ["read"] } })
  listScenarios(@Session() { session }: Caller) {
    return this.scenarios.list(session.activeOrganizationId);
  }

  @Post("scenarios")
  @MemberHasPermission({ permissions: { decision: ["write"] } })
  saveScenario(@Session() { session }: Caller, @Body() body: unknown) {
    return this.scenarios.save(session.activeOrganizationId, check(NewScenario, body));
  }

  @Delete("scenarios/:id")
  @HttpCode(204)
  @MemberHasPermission({ permissions: { decision: ["write"] } })
  deleteScenario(@Session() { session }: Caller, @Param("id", ParseUUIDPipe) id: string) {
    return this.scenarios.delete(session.activeOrganizationId, id);
  }

  @Get("decisions")
  @MemberHasPermission({ permissions: { data: ["read"] } })
  list(@Session() { session }: Caller) {
    return this.decisions.list(session.activeOrganizationId);
  }

  @Get("decisions/:id")
  @MemberHasPermission({ permissions: { data: ["read"] } })
  show(@Session() { session }: Caller, @Param("id", ParseUUIDPipe) id: string) {
    return this.decisions.show(session.activeOrganizationId, id);
  }

  @Post("decisions")
  @MemberHasPermission({ permissions: { decision: ["write"] } })
  create(@Session() { session, user }: Caller, @Body() body: unknown) {
    const { scenarioId } = check(NewDecision, body);
    return this.decisions.create(session.activeOrganizationId, user, scenarioId);
  }

  @Post("decisions/:id/text")
  @HttpCode(204)
  @MemberHasPermission({ permissions: { decision: ["write"] } })
  edit(
    @Session() { session, user }: Caller,
    @Param("id", ParseUUIDPipe) id: string,
    @Body() body: unknown,
  ) {
    return this.decisions.edit(session.activeOrganizationId, user, id, check(DecisionEdit, body));
  }

  @Post("decisions/:id/draft")
  @MemberHasPermission({ permissions: { decision: ["write"] } })
  draft(@Session() { session, user }: Caller, @Param("id", ParseUUIDPipe) id: string) {
    return this.decisions.draft(session.activeOrganizationId, user, id);
  }

  @Post("decisions/:id/proposal")
  @HttpCode(204)
  @MemberHasPermission({ permissions: { decision: ["write"] } })
  propose(
    @Session() { session, user }: Caller,
    @Param("id", ParseUUIDPipe) id: string,
    @Body() body: unknown,
  ) {
    const { version } = check(DecisionProposal, body);
    return this.decisions.propose(session.activeOrganizationId, user, id, version);
  }

  @Post("decisions/:id/answer")
  @HttpCode(204)
  @MemberHasPermission({ permissions: { decision: ["approve"] } })
  answer(
    @Session() { session, user }: Caller,
    @Param("id", ParseUUIDPipe) id: string,
    @Body() body: unknown,
  ) {
    return this.decisions.answer(
      session.activeOrganizationId,
      user,
      id,
      check(DecisionAnswer, body),
    );
  }

  @Post("decisions/:id/start")
  @HttpCode(204)
  @MemberHasPermission({ permissions: { decision: ["write"] } })
  start(
    @Session() { session, user }: Caller,
    @Param("id", ParseUUIDPipe) id: string,
    @Body() body: unknown,
  ) {
    return this.decisions.start(session.activeOrganizationId, user, id, check(DecisionStart, body));
  }
}
