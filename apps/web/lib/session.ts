import "server-only";
import { ask, client, read, requireSession } from "@workspace/app/lib/session";
import type { MetricQuery } from "@workspace/contracts";
import {
  type CompanyRole,
  Decision,
  DecisionSummary,
  Directory,
  Features,
  FilterChoices,
  type ForecastQuery,
  ForecastReply,
  MarginCheck,
  MetricResult,
  Overview,
  type OverviewQuery,
  PriceIdea,
  ProfitChange,
  type ProfitChangeQuery,
  Questions,
  roles,
  SalesDays,
  SalesImport,
  Scenario,
} from "@workspace/contracts";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { z } from "zod";
import { toSearch } from "./sales-query";

/** The open company and what this person may do in it. */
export const requireCompany = cache(async () => {
  const session = await requireSession();
  const organizationId = session.session.activeOrganizationId;
  const company = organizationId
    ? await ask((fetchOptions) =>
        client.organization.getFullOrganization({ query: { organizationId }, fetchOptions }),
      )
    : null;
  const member = company?.members.find(({ userId }) => userId === session.user.id);
  // Nothing is open, or this person was removed from it.
  if (!company || !member) redirect("/companies");
  const role = member.role as CompanyRole;
  return { session, company, member, role, can: roles[role].authorize };
});

export const listCompanies = cache(async () => {
  await requireSession();
  return (await ask((fetchOptions) => client.organization.list({ fetchOptions }))) ?? [];
});

export async function getInvitation(id: string) {
  return ask((fetchOptions) => client.organization.getInvitation({ query: { id }, fetchOptions }));
}

export async function getLoginServer(organizationId: string) {
  const result = await ask((fetchOptions) => client.sso.providers({ fetchOptions }));
  return result?.providers.find((provider) => provider.organizationId === organizationId);
}

export const getDirectory = () => read("/directory", Directory);

/** Null when the open company has no sales yet. */
export const getOverview = async (query: OverviewQuery) =>
  (await read(`/overview?${toSearch(query)}`, z.object({ overview: Overview.nullable() })))
    .overview;

/** Null when the open company has no sales yet. */
export const getProfitChange = async (query: ProfitChangeQuery) =>
  (
    await read(
      `/profit-change?${toSearch(query)}`,
      z.object({ profitChange: ProfitChange.nullable() }),
    )
  ).profitChange;

/** The first and last day with sales. Null when the open company has none yet. */
export const getSalesDays = async () =>
  (await read("/sales-days", z.object({ days: SalesDays }))).days;

export const runMetric = (query: MetricQuery) => read(`/metrics?${toSearch(query)}`, MetricResult);

export const getForecast = (query: ForecastQuery) =>
  read(`/forecast?${toSearch(query)}`, ForecastReply);

export const getFeatures = () => read("/features", Features);

export const getQuestions = () => read("/questions", Questions);

export const listMarginLimits = () => read("/margin-limits", z.array(MarginCheck));

/** The products whose price is most worth testing, best first. */
export const listPriceIdeas = (query: OverviewQuery) =>
  read(`/price-ideas?${toSearch(query)}`, z.array(PriceIdea));

export const getFilterChoices = () => read("/filter-choices", FilterChoices);

export const listImports = () => read("/imports", z.array(SalesImport));

/** The last 20, newest first. */
export const listScenarios = () => read("/scenarios", z.array(Scenario));

/** The last 100, newest first. The menu counts them on every page. */
export const listDecisions = cache(() => read("/decisions", z.array(DecisionSummary)));

export const getDecision = (id: string) =>
  z.uuid().safeParse(id).success ? read(`/decisions/${id}`, Decision) : notFound();

/** Whether this account has a password. People added by their company may not. */
export async function hasPassword() {
  const accounts = await ask((fetchOptions) => client.listAccounts({ fetchOptions }));
  return Boolean(accounts?.some(({ providerId }) => providerId === "credential"));
}
