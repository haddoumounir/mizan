import { z } from "zod";
import { english, signed, type Writer } from "./numbers.js";
import { Totals } from "./overview.js";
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
  "started",
]);
export type DecisionAction = z.infer<typeof DecisionAction>;

/** What happened since an approved change started, next to an estimate of the same days without it. */
export const DecisionOutcome = z.object({
  /** The last day counted, and how many days that makes. */
  to: z.iso.date(),
  days: z.int(),
  /** Whether the estimate follows the same days of last year, or only the weeks before the change. */
  bySeason: z.boolean(),
  without: Totals,
  /** What the scenario said the change would do to those same days. */
  expected: Totals,
  actual: Totals,
});
export type DecisionOutcome = z.infer<typeof DecisionOutcome>;

export const Decision = DecisionText.extend({
  id: z.uuid(),
  status: DecisionStatus,
  version: z.int(),
  scenario: Scenario,
  /** The first day of the change, once someone entered it. */
  startedOn: z.iso.date().nullable(),
  /** Null without that day, or without sales before and after it. */
  outcome: DecisionOutcome.nullable(),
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
export const DecisionStart = seen.extend({ startedOn: z.iso.date() });
export type DecisionStart = z.infer<typeof DecisionStart>;
export const DecisionAnswer = seen
  .extend({ approved: z.boolean(), comment: z.string().trim().max(1000) })
  .refine(({ approved, comment }) => approved || comment, "Say why you reject it");
export type DecisionAnswer = z.infer<typeof DecisionAnswer>;

/** "+3%", for a change that is already in percent. */
const percentChange = (value: number, { percent }: Writer) => signed(value, percent(value / 100));

function comparison(now: number, before: number, { percent }: Writer, write: Writer["money"]) {
  if (before <= 0) return write(now);
  const change = now / before - 1;
  return `${write(now)} (${signed(change, percent(change))})`;
}

/** Which sales a scenario is about. */
export function scenarioScope({ query }: Pick<Scenario, "query">, { t } = english) {
  const { country, store, category, subcategory, product } = query;
  const what = [category, subcategory, product].filter(Boolean).join(", ") || t("All sales");
  return `${what}${country ? t(" in {country}", { country }) : ""}${store ? t(", store {store}", { store }) : ""}`;
}

/** Closing a store also saves its running costs, which are not part of gross profit. */
export const profitLabel = ({ saved }: Scenario["result"], { t } = english) =>
  t(saved === undefined ? "Gross profit" : "Gross profit and saved costs");

/** What the break-even point means, in words. */
export function breakEvenText(
  { breakEven, cases, saved }: Scenario["result"],
  { t, percent } = english,
) {
  const units = percent(breakEven ?? 0);
  if (saved !== undefined) {
    if (breakEven === null) return t("This store earns no gross profit, so closing it loses none.");
    if (saved === 0) return t("Closing saves nothing until you enter what the store costs to run.");
    return breakEven <= -1
      ? t("Closing pays off even if every one of its sales is lost.")
      : t("Closing pays off unless more than {units} of its sales are lost.", { units });
  }
  if (breakEven === null) {
    return cases.middle.profit > 0
      ? t("These sales earn nothing per unit today, so there is no profit to break even with.")
      : t("Each unit would earn nothing, so no number of units keeps today's profit.");
  }
  if (Math.abs(breakEven) < 0.0005) return t("Profit stays the same if units stay the same.");
  return breakEven < 0
    ? t("Profit grows unless units fall by more than {units}.", { units })
    : t("Units must grow by more than {units} for profit to grow.", { units });
}

const enoughDays = 28;

/** How a change turned out, in words. */
export function outcomeText({ days, without, expected, actual }: DecisionOutcome, w = english) {
  const { t, money } = w;
  const gained = actual.profit - without.profit;
  const hoped = expected.profit - without.profit;
  const write = (value: number) => signed(Math.round(value), money(Math.abs(value)));
  return {
    title:
      days < enoughDays
        ? t("Too early to say")
        : gained >= hoped
          ? t("It did at least as well as expected")
          : gained > 0
            ? t("It helped, but less than expected")
            : t("It has not paid off so far"),
    text: t("Gross profit: {gained} compared with no change. You expected {hoped}.", {
      gained: write(gained),
      hoped: write(hoped),
    }),
  };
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
export function decisionFacts({ query, baseline, changes, result }: Scenario, w = english) {
  const { t, amount, money, percent } = w;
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
      label: t(partLabels[part]),
      value: signed(parts[part], money(Math.abs(parts[part]))),
    }));
  const comparable = previous.units !== 0 || previous.revenue !== 0;
  return {
    now: [
      { label: t("Gross profit"), value: comparison(current.profit, previous.profit, w, money) },
      { label: t("Revenue"), value: comparison(current.revenue, previous.revenue, w, money) },
      { label: t("Units"), value: comparison(current.units, previous.units, w, amount) },
      {
        label: t("Margin"),
        value: current.revenue > 0 ? percent(current.profit / current.revenue) : t("None"),
      },
    ],
    /** What the profit of each case is made of. */
    profitLabel: profitLabel(result, w),
    /** Empty when there is nothing to compare with. */
    causes: comparable ? causes : [],
    tested: changes.closing
      ? [
          { label: t("Close store"), value: query.store ?? "" },
          { label: t("Running costs saved"), value: money(changes.closing.costs) },
          { label: t("Sales lost"), value: percent(changes.closing.lost / 100) },
        ]
      : [
          ...(changes.price ? [{ label: t("Price"), value: percentChange(changes.price, w) }] : []),
          ...(changes.cost
            ? [{ label: t("Unit cost"), value: percentChange(changes.cost, w) }]
            : []),
          ...(changes.discount
            ? [
                {
                  label: t("Average discount"),
                  value: t("{from} to {to}", {
                    from: percent(baseline.discount),
                    to: percent(result.discount),
                  }),
                },
              ]
            : []),
          {
            label: t("Customers"),
            value: t("Buy {share} less for each 1% they pay more", {
              share: percent(changes.sensitivity / 100),
            }),
          },
        ],
    cases: caseNames.map((name) => {
      const { units, revenue, profit } = result.cases[name];
      return {
        name,
        label: t(caseLabels[name]),
        units: comparison(units, current.units, w, amount),
        revenue: comparison(revenue, current.revenue, w, money),
        profit: comparison(profit, current.profit, w, money),
        gain: signed(profit - current.profit, money(Math.abs(profit - current.profit))),
      };
    }),
    breakEven: breakEvenText(result, w),
  };
}
