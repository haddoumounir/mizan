import "server-only";
import { ask, client, read, requireSession } from "@workspace/app/lib/session";
import {
  type CompanyRole,
  Directory,
  Overview,
  type OverviewRange,
  roles,
  SalesImport,
} from "@workspace/contracts";
import { redirect } from "next/navigation";
import { cache } from "react";
import { z } from "zod";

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
export const getOverview = async (range: OverviewRange) =>
  (await read(`/overview?range=${range}`, z.object({ overview: Overview.nullable() }))).overview;

export const listImports = () => read("/imports", z.array(SalesImport));

/** Whether this account has a password. People added by their company may not. */
export async function hasPassword() {
  const accounts = await ask((fetchOptions) => client.listAccounts({ fetchOptions }));
  return Boolean(accounts?.some(({ providerId }) => providerId === "credential"));
}
