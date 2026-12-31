import type { ProfitChange, ProfitParts } from "@workspace/contracts";
import { t, tl } from "@workspace/ui/lib/language";
import { causes } from "./causes";

/**
 * The change as flows: the earlier profit splits into what was lost and what is left, and the gains
 * join what is left. Null when that cannot be drawn, because a flow cannot be less than nothing.
 */
export function profitFlow({
  previous,
  current,
  parts,
}: Pick<ProfitChange, "previous" | "current" | "parts">) {
  const moved = (Object.entries(parts) as [keyof ProfitParts, number][]).filter(
    ([, value]) => Math.round(value) !== 0,
  );
  const lost = moved.reduce((sum, [, value]) => sum + Math.min(0, value), 0);
  const left = previous.profit + lost;
  if (left <= 0 || current.profit <= 0) return null;
  return {
    nodes: [
      { name: t("Before"), category: "source" as const },
      { name: t("Now"), category: "outcome" as const },
      ...moved.map(([part, value]) => ({
        name: tl(causes[part].label),
        category: value < 0 ? ("outcome" as const) : ("source" as const),
      })),
    ],
    links: [
      { source: 0, target: 1, value: left },
      ...moved.map(([, value], index) =>
        value < 0
          ? { source: 0, target: index + 2, value: -value }
          : { source: index + 2, target: 1, value },
      ),
    ],
  };
}
