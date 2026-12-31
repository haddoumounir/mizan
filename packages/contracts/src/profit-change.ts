import { z } from "zod";
import { OverviewRange, Totals } from "./overview.js";

const name = z.string().min(1).max(1000).optional();

/** Narrows every number to a part of the sales. */
export const SalesFilters = z.object({
  country: name,
  store: name,
  category: name,
  subcategory: name,
});
export type SalesFilters = z.infer<typeof SalesFilters>;

export const OverviewQuery = SalesFilters.extend({
  /** The name or the code of one product. */
  product: z.string().trim().min(1).max(200).optional(),
  range: OverviewRange.default("12m"),
});
export type OverviewQuery = z.infer<typeof OverviewQuery>;

/** What the breakdown can compare. The answer depends on it, see the README. */
export const SplitBy = z.enum(["category", "subcategory", "product", "country", "store"]);
export type SplitBy = z.infer<typeof SplitBy>;

export const ProfitChangeQuery = OverviewQuery.extend({ by: SplitBy.default("subcategory") });
export type ProfitChangeQuery = z.infer<typeof ProfitChangeQuery>;

/** What there is to choose from in the filters. */
export const FilterChoices = z.object({
  countries: z.array(z.string()),
  stores: z.array(z.object({ code: z.string(), name: z.string() })),
  categories: z.array(z.object({ name: z.string(), subcategories: z.array(z.string()) })),
});
export type FilterChoices = z.infer<typeof FilterChoices>;

/** Why profit moved. These always add up to the whole change. */
export const ProfitParts = z.object({
  price: z.number(),
  cost: z.number(),
  volume: z.number(),
  mix: z.number(),
  new: z.number(),
  dropped: z.number(),
});
export type ProfitParts = z.infer<typeof ProfitParts>;

export const ProfitChange = z.object({
  /** The first and last day of the period, and the first day of the one it is compared with. */
  from: z.iso.date(),
  to: z.iso.date(),
  previousFrom: z.iso.date(),
  current: Totals,
  previous: Totals,
  /** The average discount now, as a share of the full price. 0 when the sales have no full price. */
  discount: z.number(),
  parts: ProfitParts,
  /** The groups that moved profit most. Each one's parts add up to its own change. */
  groups: z.array(
    z.object({
      /** What to filter by to look inside. Null for the smaller groups added together. */
      key: z.string().nullable(),
      name: z.string(),
      current: z.number(),
      previous: z.number(),
      parts: ProfitParts,
    }),
  ),
});
export type ProfitChange = z.infer<typeof ProfitChange>;
