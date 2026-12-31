import type { ProfitChange, Totals } from "@workspace/contracts";
import { formatCompact } from "@workspace/ui/lib/dashboardblocks/format";
import { tl } from "@workspace/ui/lib/language";
import { formatMoneyCompact, formatUnitMoney } from "@workspace/ui/lib/money";

// In the order of the corners, from the top: the longest names have room above and below.
const measures = [
  {
    key: "profit",
    label: "Profit per unit",
    of: (all: Totals) => all.profit / all.units,
    format: formatUnitMoney,
  },
  { key: "units", label: "Units sold", of: ({ units }: Totals) => units, format: formatCompact },
  {
    key: "price",
    label: "Price per unit",
    of: (all: Totals) => all.revenue / all.units,
    format: formatUnitMoney,
  },
  {
    key: "cost",
    label: "Cost per unit",
    of: (all: Totals) => (all.revenue - all.profit) / all.units,
    format: formatUnitMoney,
  },
  {
    key: "revenue",
    label: "Revenue",
    of: ({ revenue }: Totals) => revenue,
    format: formatMoneyCompact,
  },
];

/** What profit is made of, now and before. `index` is now for every 100 before. */
export function compareWithBefore({
  current,
  previous,
}: Pick<ProfitChange, "current" | "previous">) {
  if (current.units <= 0 || previous.units <= 0) return [];
  return (
    measures
      .map(({ key, label, of, format }) => {
        const [before, now] = [of(previous), of(current)];
        return { key, label: tl(label), format, before, now, index: (now / before) * 100 };
      })
      // A share of nothing, or of a loss, says nothing.
      .filter(({ before }) => before > 0)
  );
}
