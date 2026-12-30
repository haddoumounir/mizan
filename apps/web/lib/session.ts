import "server-only";
import { type CompanyRole, Directory, roles } from "@workspace/contracts";
import { createAuthClient } from "better-auth/client";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { plugins } from "./auth-plugins";
import { visitorHeaders } from "./visitor";

const client = createAuthClient({ baseURL: process.env.API_URL, plugins });

/** The visitor's own cookies, so the API answers as if they had asked it themselves. */
async function asVisitor() {
  const incoming = await headers();
  return { cookie: incoming.get("cookie") ?? "", ...visitorHeaders(incoming) };
}

/** The API client for server components. Throws when the API itself is failing. */
async function ask<T>(
  call: (fetchOptions: {
    headers: Record<string, string>;
    cache: "no-store";
  }) => Promise<{ data: T | null; error: { status: number; message?: string } | null }>,
): Promise<T | null> {
  const { data, error } = await call({ headers: await asVisitor(), cache: "no-store" });
  if (error && (error.status === 0 || error.status >= 500 || error.status === 429)) {
    throw new Error(`The API answered ${error.status}: ${error.message}`);
  }
  return data;
}

export const getSession = cache(() => ask((fetchOptions) => client.getSession({ fetchOptions })));

export async function requireSession() {
  return (await getSession()) ?? redirect("/sign-in");
}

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

export async function listCompanies() {
  await requireSession();
  return (await ask((fetchOptions) => client.organization.list({ fetchOptions }))) ?? [];
}

export async function getInvitation(id: string) {
  return ask((fetchOptions) => client.organization.getInvitation({ query: { id }, fetchOptions }));
}

export async function getLoginServer(organizationId: string) {
  const result = await ask((fetchOptions) => client.sso.providers({ fetchOptions }));
  return result?.providers.find((provider) => provider.organizationId === organizationId);
}

export async function getDirectory() {
  const response = await fetch(`${process.env.API_URL}/api/directory`, {
    headers: await asVisitor(),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`The API answered ${response.status}`);
  return Directory.parse(await response.json());
}

/** Whether this account has a password. People added by their company may not. */
export async function hasPassword() {
  const accounts = await ask((fetchOptions) => client.listAccounts({ fetchOptions }));
  return Boolean(accounts?.some(({ providerId }) => providerId === "credential"));
}

export async function listUsers(search: string, page: number, pageSize: number) {
  return ask((fetchOptions) =>
    client.admin.listUsers({
      query: {
        ...(search ? { searchValue: search, searchField: "email" as const } : {}),
        limit: pageSize,
        offset: (page - 1) * pageSize,
        sortBy: "createdAt",
        sortDirection: "desc",
      },
      fetchOptions,
    }),
  );
}
