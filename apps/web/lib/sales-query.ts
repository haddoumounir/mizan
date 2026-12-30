import type { ProfitChangeQuery } from "@workspace/contracts";

/** The chosen period and filters as they are written in the address bar. */
export const toSearch = (query: Partial<ProfitChangeQuery>) =>
  new URLSearchParams(Object.entries(query).filter(([, value]) => value !== undefined)).toString();
