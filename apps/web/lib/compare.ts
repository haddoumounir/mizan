import type { ProfitChange, Totals } from "@workspace/contracts";

// In the order of the corners, from the top: the longest names have room above and below.
const measures = [
  { key: "profit", label: "Profit per unit", of: (all: Totals) => all.profit / all.units },
  { key: "units", label: "Units sold", of: ({ units }: Totals) => units },
  { key: "price", label: "Price per unit", of: (all: Totals) => all.revenue / all.units },
  {
    key: "cost",
    label: "Cost per unit",
    of: (all: Totals) => (all.revenue - all.profit) / all.units,
  },
  { key: "revenue", label: "Revenue", of: ({ revenue }: Totals) => revenue },
];

/** What profit is made of, now and before. `index` is now for every 100 before. */
export function compareWithBefore({
  current,
  previous,
}: Pick<ProfitChange, "current" | "previous">) {
  if (current.units <= 0 || previous.units <= 0) return [];
  return (
    measures
      .map(({ key, label, of }) => {
        const [before, now] = [of(previous), of(current)];
        return { key, label, before, now, index: (now / before) * 100 };
      })
      // A share of nothing, or of a loss, says nothing.
      .filter(({ before }) => before > 0)
  );
}
