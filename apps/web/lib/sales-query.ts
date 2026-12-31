import type { MetricQuery, ProfitChangeQuery } from "@workspace/contracts";

/** The chosen period and filters as they are written in the address bar. */
export const toSearch = (query: Partial<ProfitChangeQuery> | Partial<MetricQuery>) =>
  new URLSearchParams(
    Object.entries(query).flatMap(([key, value]) =>
      value === undefined ? [] : [[key, String(value)]],
    ),
  ).toString();
