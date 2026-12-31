import { z } from "zod";
import { Totals } from "./overview.js";
import { OverviewQuery, ProfitChange } from "./profit-change.js";

/** What a scenario changes. Prices and costs in percent, the average discount in points. */
export const ScenarioChanges = z.object({
  price: z.number().min(-50).max(50),
  cost: z.number().min(-50).max(50),
  discount: z.number().min(-50).max(50),
  /** How many percent of units are lost when customers pay 1% more. A guess, not a measurement. */
  sensitivity: z.number().min(0).max(5),
  /** Closes the store that the query is about, in place of any other change. */
  closing: z
    .object({
      /** What running the store cost in these days. Sales files do not have it, so people type it. */
      costs: z.number().min(0).max(1_000_000_000),
      /** The percent of its units nobody would buy in another store. A guess, like the above. */
      lost: z.number().min(0).max(100),
    })
    .optional(),
});
export type ScenarioChanges = z.infer<typeof ScenarioChanges>;

const ScenarioCase = z.object({
  sensitivity: z.number(),
  units: z.number(),
  revenue: z.number(),
  profit: z.number(),
});

/** What would happen, all else staying the same. */
export const ScenarioResult = z.object({
  /** The average discount afterwards, as a share of the full price. */
  discount: z.number(),
  /** Customers react half as much as expected, as expected, and one and a half times as much. */
  cases: z.object({ low: ScenarioCase, middle: ScenarioCase, high: ScenarioCase }),
  /**
   * The change in units that leaves profit where it was: -0.05 when 5% can be lost, 0.1 when 10%
   * more must be sold. Null when no number of units does. It needs no guess about customers.
   */
  breakEven: z.number().nullable(),
  /** The running costs that closing a store saves. They are counted in the profit of each case. */
  saved: z.number().optional(),
});
export type ScenarioResult = z.infer<typeof ScenarioResult>;

/** The sales a scenario starts from. Kept with it, so that later imports never change it. */
export const ScenarioBaseline = ProfitChange.omit({ groups: true });
export type ScenarioBaseline = z.infer<typeof ScenarioBaseline>;

/** What the simulator starts with, and what the list of prices to test tries on every product. */
export const firstTest = { price: 3, cost: 0, discount: 0, sensitivity: 1.5 };

/** The products that would earn most from that test, best first. */
export const PriceIdea = Totals.extend({
  /** What to filter by to see this product alone. */
  product: z.string(),
  name: z.string(),
});
export type PriceIdea = z.infer<typeof PriceIdea>;

/** Without sales and revenue there is no price per unit to change. */
export const canSimulate = ({ current }: Pick<ScenarioBaseline, "current">) =>
  current.units > 0 && current.revenue > 0;

export function simulate(
  { current, discount }: Pick<ScenarioBaseline, "current" | "discount">,
  changes: ScenarioChanges,
): ScenarioResult {
  if (changes.closing) return closeStore({ current, discount }, changes.closing);
  const price = current.revenue / current.units;
  const cost = (current.revenue - current.profit) / current.units;
  // A discount cannot go below nothing, and something must still be paid.
  const largest = Math.max(discount, 0.95);
  const newDiscount = Math.min(Math.max(discount + changes.discount / 100, 0), largest);
  const priceRatio = ((1 + changes.price / 100) * (1 - newDiscount)) / (1 - discount);
  const newPrice = price * priceRatio;
  const newCost = cost * (1 + changes.cost / 100);

  const scenarioCase = (sensitivity: number) => {
    const units = current.units * priceRatio ** -sensitivity;
    return { sensitivity, units, revenue: units * newPrice, profit: units * (newPrice - newCost) };
  };
  const margin = price - cost;
  const newMargin = newPrice - newCost;
  return {
    discount: newDiscount,
    cases: {
      low: scenarioCase(changes.sensitivity * 0.5),
      middle: scenarioCase(changes.sensitivity),
      high: scenarioCase(changes.sensitivity * 1.5),
    },
    breakEven: margin > 0 && newMargin > 0 ? margin / newMargin - 1 : null,
  };
}

/** The sales that move to other stores keep their profit per unit, and the running costs are saved. */
function closeStore(
  { current, discount }: Pick<ScenarioBaseline, "current" | "discount">,
  { costs, lost }: NonNullable<ScenarioChanges["closing"]>,
): ScenarioResult {
  const scenarioCase = (share: number) => {
    const kept = 1 - Math.min(1, share / 100);
    return {
      sensitivity: 0,
      units: current.units * kept,
      revenue: current.revenue * kept,
      profit: current.profit * kept + costs,
    };
  };
  return {
    discount,
    cases: {
      low: scenarioCase(lost * 0.5),
      middle: scenarioCase(lost),
      high: scenarioCase(lost * 1.5),
    },
    breakEven: current.profit > 0 ? -costs / current.profit : null,
    saved: costs,
  };
}

export const NewScenario = z
  .object({
    name: z.string().trim().min(1, "Give the scenario a name").max(100),
    query: OverviewQuery,
    changes: ScenarioChanges.refine(
      ({ price, cost, discount, closing }) =>
        closing || price !== 0 || cost !== 0 || discount !== 0,
      "Change a price, a cost or a discount first",
    ),
  })
  .refine(({ query, changes }) => !changes.closing || query.store, "Choose the store to close");
export type NewScenario = z.infer<typeof NewScenario>;

export const Scenario = z.object({
  id: z.uuid(),
  name: z.string(),
  query: OverviewQuery,
  changes: ScenarioChanges,
  baseline: ScenarioBaseline,
  result: ScenarioResult,
  createdAt: z.iso.datetime(),
});
export type Scenario = z.infer<typeof Scenario>;
