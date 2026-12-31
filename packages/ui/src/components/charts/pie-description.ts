import { t } from "@workspace/ui/lib/language";
import {
  type ChartDescription,
  type ChartText,
  describeRows,
  most,
  percent,
  plural,
} from "./chart-description";

interface Slice {
  label: string;
  value: number;
}

export function describePie(
  data: readonly Slice[],
  { formatValue, maxRows, rowLabel = t("Slice"), valueLabel = t("Value") }: ChartText
): ChartDescription {
  const total = data.reduce((sum, slice) => sum + slice.value, 0);
  const text = (slice: Slice | undefined) =>
    slice
      ? `${slice.label} ${formatValue(slice.value)} (${percent(slice.value, total)})`
      : "";
  return describeRows({
    title: t("Pie chart"),
    rowLabel,
    columns: [
      { key: "value", label: valueLabel },
      { key: "share", label: t("Share") },
    ],
    rows: data.map((slice) => ({
      header: slice.label,
      cells: [formatValue(slice.value), percent(slice.value, total)],
    })),
    summary:
      data.length === 0
        ? t("{kind} with no data.", { kind: t("Pie chart") })
        : t("Pie chart with {slices}, {total} in total. Largest, {largest}. Smallest, {smallest}.", {
            slices: plural(data.length, "slice"),
            total: formatValue(total),
            largest: text(most(data, (slice) => slice.value)),
            smallest: text(most(data, (slice) => -slice.value)),
          }),
    noun: "slices",
    maxRows,
    sizes: data.map((slice) => slice.value),
  });
}
