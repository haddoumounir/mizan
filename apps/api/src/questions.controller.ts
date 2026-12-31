import { Body, Controller, Get, HttpCode, Post, Query } from "@nestjs/common";
import { MemberHasPermission, Session } from "@thallesp/nestjs-better-auth";
import { ForecastQuery, MarginLimit, MetricQuery, NewQuestion } from "@workspace/contracts";
import { check } from "./check.js";
import type { Person } from "./decisions.js";
import { Forecasts } from "./forecasts.js";
import { MarginLimits } from "./margin-limits.js";
import { Queries } from "./queries.js";
import { QuestionLog } from "./questions.js";

type Caller = { session: { activeOrganizationId: string }; user: Person };

/** The guard has checked that the caller still belongs to the session's company. */
@Controller("api")
export class QuestionsController {
  constructor(
    private readonly queries: Queries,
    private readonly questions: QuestionLog,
    private readonly limits: MarginLimits,
    private readonly forecasts: Forecasts,
  ) {}

  @Get("sales-days")
  @MemberHasPermission({ permissions: { data: ["read"] } })
  async days(@Session() { session }: Caller) {
    // Wrapped, because an empty answer would not be valid JSON.
    return { days: await this.queries.days(session.activeOrganizationId) };
  }

  @Get("metrics")
  @MemberHasPermission({ permissions: { data: ["read"] } })
  metrics(@Session() { session }: Caller, @Query() query: unknown) {
    return this.queries.run(session.activeOrganizationId, check(MetricQuery, query));
  }

  @Get("features")
  @MemberHasPermission({ permissions: { data: ["read"] } })
  features() {
    return { ask: this.questions.canAsk, forecast: this.forecasts.canForecast };
  }

  @Get("forecast")
  @MemberHasPermission({ permissions: { data: ["read"] } })
  forecast(@Session() { session }: Caller, @Query() query: unknown) {
    return this.forecasts.forecast(session.activeOrganizationId, check(ForecastQuery, query));
  }

  @Get("margin-limits")
  @MemberHasPermission({ permissions: { data: ["read"] } })
  listLimits(@Session() { session }: Caller) {
    return this.limits.list(session.activeOrganizationId);
  }

  @Post("margin-limits")
  @HttpCode(204)
  @MemberHasPermission({ permissions: { decision: ["write"] } })
  setLimit(@Session() { session }: Caller, @Body() body: unknown) {
    return this.limits.set(session.activeOrganizationId, check(MarginLimit, body));
  }

  @Post("margin-limits/remove")
  @HttpCode(204)
  @MemberHasPermission({ permissions: { decision: ["write"] } })
  removeLimit(@Session() { session }: Caller, @Body() body: unknown) {
    const { category } = check(MarginLimit.pick({ category: true }), body);
    return this.limits.remove(session.activeOrganizationId, category);
  }

  @Get("questions")
  @MemberHasPermission({ permissions: { data: ["read"] } })
  list(@Session() { session }: Caller) {
    return this.questions.list(session.activeOrganizationId);
  }

  @Post("questions")
  @MemberHasPermission({ permissions: { data: ["read"] } })
  ask(@Session() { session, user }: Caller, @Body() body: unknown) {
    return this.questions.ask(session.activeOrganizationId, user, check(NewQuestion, body).text);
  }
}
