import { z } from "zod";
import { Scenario } from "./scenario.js";

export const DecisionText = z.object({
  title: z.string().trim().min(1, "Give the decision a title").max(150),
  recommendation: z.string().trim().max(5000),
  assumptions: z.string().trim().max(5000),
});
export type DecisionText = z.infer<typeof DecisionText>;

export const DecisionStatus = z.enum(["draft", "proposed", "approved", "rejected"]);
export type DecisionStatus = z.infer<typeof DecisionStatus>;

export const DecisionAction = z.enum([
  "created",
  "drafted",
  "edited",
  "proposed",
  "approved",
  "rejected",
]);
export type DecisionAction = z.infer<typeof DecisionAction>;

export const Decision = DecisionText.extend({
  id: z.uuid(),
  status: DecisionStatus,
  version: z.int(),
  scenario: Scenario,
  /** Oldest first. */
  history: z.array(
    z.object({
      id: z.int(),
      at: z.iso.datetime(),
      userName: z.string(),
      action: DecisionAction,
      comment: z.string().nullable(),
      content: DecisionText.nullable(),
    }),
  ),
  /** Whether this Mizan has an AI model to write a first draft with. */
  canDraft: z.boolean(),
});
export type Decision = z.infer<typeof Decision>;

export const DecisionSummary = Decision.pick({ id: true, title: true, status: true }).extend({
  updatedAt: z.iso.datetime(),
  scenario: Scenario.pick({ name: true, baseline: true, result: true }),
});
export type DecisionSummary = z.infer<typeof DecisionSummary>;

export const NewDecision = z.object({ scenarioId: z.uuid() });

/** The version is the one the person was looking at. */
const seen = z.object({ version: z.int() });
export const DecisionEdit = DecisionText.extend(seen.shape);
export type DecisionEdit = z.infer<typeof DecisionEdit>;
export const DecisionProposal = seen;
export const DecisionAnswer = seen
  .extend({ approved: z.boolean(), comment: z.string().trim().max(1000) })
  .refine(({ approved, comment }) => approved || comment, "Say why you reject it");
export type DecisionAnswer = z.infer<typeof DecisionAnswer>;

const whole = new Intl.NumberFormat("en", { maximumFractionDigits: 0 });
const oneDecimal = new Intl.NumberFormat("en", { maximumFractionDigits: 1 });
const amount = (value: number) => whole.format(value).replace("-0", "0").replace("-", "−");
/** All amounts are in euros, as in the app. */
const money = (value: number) => amount(value).replace(/\d/, "€$&");
const percent = (ratio: number) => `${oneDecimal.format(Math.abs(ratio) * 100)}%`;
const signed = (value: number, text: string) => `${value > 0 ? "+" : value < 0 ? "−" : ""}${text}`;

/** "+3%", for a change that is already in percent. */
const percentChange = (value: number) => signed(value, percent(value / 100));

function comparison(now: number, before: number, write = money) {
  if (before <= 0) return write(now);
  const change = now / before - 1;
  return `${write(now)} (${signed(change, percent(change))})`;
}

/** Which sales a scenario is about. */
export function scenarioScope({ query }: Pick<Scenario, "query">) {
  const { country, store, category, subcategory } = query;
  const what = [category, subcategory].filter(Boolean).join(", ") || "All sales";
  return `${what}${country ? ` in ${country}` : ""}${store ? `, store ${store}` : ""}`;
}

/** What the break-even point means, in words. */
export function breakEvenText({ breakEven, cases }: Scenario["result"]) {
  if (breakEven === null) {
    return cases.middle.profit > 0
      ? "These sales earn nothing per unit today, so there is no profit to break even with."
      : "Each unit would earn nothing, so no number of units keeps today's profit.";
  }
  if (Math.abs(breakEven) < 0.0005) return "Profit stays the same if units stay the same.";
  return breakEven < 0
    ? `Profit grows unless units fall by more than ${percent(breakEven)}.`
    : `Units must grow by more than ${percent(breakEven)} for profit to grow.`;
}

export const caseLabels = {
  low: "Customers react less",
  middle: "As expected",
  high: "Customers react more",
} as const;
export const caseNames = ["low", "middle", "high"] as const;

/**
 * Every number behind a decision, written once: the page and the PDF show these, and the AI may
 * use no others.
 */
export function decisionFacts({ baseline, changes, result }: Scenario) {
  const { current, previous, parts } = baseline;
  const partLabels = {
    price: "Price",
    cost: "Unit cost",
    volume: "Volume",
    mix: "Mix",
    new: "New",
    dropped: "Dropped",
  };
  const causes = (Object.keys(partLabels) as (keyof typeof partLabels)[])
    .filter((part) => Math.round(parts[part]) !== 0)
    .map((part) => ({
      label: partLabels[part],
      value: signed(parts[part], money(Math.abs(parts[part]))),
    }));
  const comparable = previous.units !== 0 || previous.revenue !== 0;
  return {
    now: [
      { label: "Gross profit", value: comparison(current.profit, previous.profit) },
      { label: "Revenue", value: comparison(current.revenue, previous.revenue) },
      { label: "Units", value: comparison(current.units, previous.units, amount) },
      {
        label: "Margin",
        value: current.revenue > 0 ? percent(current.profit / current.revenue) : "None",
      },
    ],
    /** Empty when there is nothing to compare with. */
    causes: comparable ? causes : [],
    tested: [
      ...(changes.price ? [{ label: "Price", value: percentChange(changes.price) }] : []),
      ...(changes.cost ? [{ label: "Unit cost", value: percentChange(changes.cost) }] : []),
      ...(changes.discount
        ? [
            {
              label: "Average discount",
              value: `${percent(baseline.discount)} to ${percent(result.discount)}`,
            },
          ]
        : []),
      {
        label: "Customers",
        value: `Buy ${percent(changes.sensitivity / 100)} less for each 1% they pay more`,
      },
    ],
    cases: caseNames.map((name) => {
      const { units, revenue, profit } = result.cases[name];
      return {
        name,
        label: caseLabels[name],
        units: comparison(units, current.units, amount),
        revenue: comparison(revenue, current.revenue),
        profit: comparison(profit, current.profit),
        gain: signed(profit - current.profit, money(Math.abs(profit - current.profit))),
      };
    }),
    breakEven: breakEvenText(result),
  };
}
