import { z } from "zod";

const Change = z.object({ current: z.number(), previous: z.number() });

/** What a site admin sees about Mizan itself. Never anything from inside a company. */
export const SiteOverview = z.object({
  /** Totals now, and 30 days ago. */
  accounts: Change,
  companies: Change,
  /** Added in the last 30 days, and in the 30 days before. */
  newAccounts: Change,
  newCompanies: Change,
  newAccountsPerDay: z.array(Change.extend({ from: z.iso.date() })),
});
export type SiteOverview = z.infer<typeof SiteOverview>;

export const sitePageSize = 25;

export const SiteCompanies = z.object({
  total: z.number(),
  companies: z.array(
    z.object({ id: z.string(), name: z.string(), createdAt: z.iso.date(), members: z.number() }),
  ),
});
export type SiteCompanies = z.infer<typeof SiteCompanies>;
