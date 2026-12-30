import "server-only";
import { ask, client, read, requireSession } from "@workspace/app/lib/session";
import { SiteCompanies, SiteOverview, sitePageSize } from "@workspace/contracts";
import { redirect } from "next/navigation";

/** The API checks this again for everything below. */
export async function requireSiteAdmin() {
  const { user } = await requireSession();
  if (user.role !== "admin") redirect("/no-access");
  return user;
}

export const getSiteOverview = () => read("/site/overview", SiteOverview);

export const listCompanies = (search: string, page: number) =>
  read(`/site/companies?${new URLSearchParams({ search, page: String(page) })}`, SiteCompanies);

export const listAccounts = (search: string, page: number) =>
  ask((fetchOptions) =>
    client.admin.listUsers({
      query: {
        ...(search ? { searchValue: search, searchField: "email" as const } : {}),
        limit: sitePageSize,
        offset: (page - 1) * sitePageSize,
        // Visitors trying the demo have no account.
        filterField: "isAnonymous",
        filterValue: false,
        sortBy: "createdAt",
        sortDirection: "desc",
      },
      fetchOptions,
    }),
  );

/** What a list page was asked for in its address. */
export function readSearch(params: Record<string, string | string[] | undefined>) {
  return {
    search: typeof params.q === "string" ? params.q.trim() : "",
    page: Math.max(1, Number.parseInt(String(params.page), 10) || 1),
  };
}
