import type { ProfitChange, ProfitParts, Totals } from "@workspace/contracts";

/** One product, category, store and so on, in the period before and in the current one. */
export type Group = { key: string; name: string; previous: Totals; current: Totals };

const none: ProfitParts = { price: 0, cost: 0, volume: 0, mix: 0, new: 0, dropped: 0 };
const partNames = Object.keys(none) as (keyof ProfitParts)[];
const shownGroups = 50;

/** Without the last traces of dividing and multiplying, so that nothing shows as nothing. */
const tidy = (amount: number) => (Math.abs(amount) < 1e-6 ? 0 : amount);
const total = (rows: number[]) => rows.reduce((sum, value) => sum + value, 0);

/**
 * Splits a change in profit into its causes. Units are q, the average price p and cost c, all
 * units together Q, and 0 and 1 are the period before and the current one:
 *
 *   price    q1 × (p1 − p0)
 *   cost    −q1 × (c1 − c0)
 *   volume   (Q1 ÷ Q0 − 1) × profit0            as if every group grew at the same speed
 *   mix      (q1 − q0 × Q1 ÷ Q0) × (p0 − c0)    what growing faster or slower than that did
 *
 * For each group these four add up to profit1 − profit0, so they do for the company too. A group
 * without units in one of the periods has no price to compare: all its change is new or dropped.
 */
export function explainProfit(groups: Group[]): Pick<ProfitChange, "parts" | "groups"> {
  // Returns can leave a group with zero units or fewer, which has no meaningful price either.
  const inBoth = groups.filter((group) => group.previous.units > 0 && group.current.units > 0);
  const growth =
    total(inBoth.map(({ current }) => current.units)) /
    total(inBoth.map(({ previous }) => previous.units));

  const explained = groups.map(({ key, name, previous, current }) => {
    const change = current.profit - previous.profit;
    const row = { key, name, current: current.profit, previous: previous.profit };
    if (previous.units <= 0 || current.units <= 0) {
      const sold = current.units > 0;
      return { ...row, parts: { ...none, [sold ? "new" : "dropped"]: change } };
    }
    const priceBefore = previous.revenue / previous.units;
    const profitPerUnitBefore = previous.profit / previous.units;
    const costBefore = priceBefore - profitPerUnitBefore;
    const costNow = current.revenue - current.profit;
    return {
      ...row,
      parts: {
        ...none,
        price: tidy(current.revenue - current.units * priceBefore),
        cost: tidy(current.units * costBefore - costNow),
        volume: tidy((growth - 1) * previous.profit),
        mix: tidy((current.units - previous.units * growth) * profitPerUnitBefore),
      },
    };
  });

  const add = (rows: { parts: ProfitParts }[]) =>
    Object.fromEntries(
      partNames.map((part) => [part, total(rows.map(({ parts }) => parts[part]))]),
    ) as ProfitParts;
  const size = (row: { current: number; previous: number }) => Math.abs(row.current - row.previous);
  explained.sort((a, b) => size(b) - size(a));
  const rest = explained.slice(shownGroups);
  return {
    parts: add(explained),
    groups: [
      ...explained.slice(0, shownGroups),
      ...(rest.length
        ? [
            {
              key: null,
              name: `${rest.length} others`,
              current: total(rest.map(({ current }) => current)),
              previous: total(rest.map(({ previous }) => previous)),
              parts: add(rest),
            },
          ]
        : []),
    ],
  };
}
