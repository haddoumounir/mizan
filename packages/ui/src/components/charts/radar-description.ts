import { t } from "@workspace/ui/lib/language";
import {
  type ChartDescription,
  type ChartTableColumn,
  type ChartText,
  describeRows,
  listOf,
  most,
  NO_DATA,
  plural,
} from "./chart-description";

interface RadarSeries {
  label: string;
  values: Record<string, number>;
}

export function describeRadar(
  data: readonly RadarSeries[],
  metrics: readonly ChartTableColumn[],
  { formatValue, maxRows, rowLabel = t("Series") }: ChartText
): ChartDescription {
  const cell = (values: Record<string, number>, key: string) => {
    const value = values[key];
    return value === undefined ? t(NO_DATA) : formatValue(value);
  };
  const details = data.map(({ label, values }) => {
    const known = metrics.filter(({ key }) => values[key] !== undefined);
    const high = most(known, ({ key }) => values[key] ?? 0);
    const low = most(known, ({ key }) => -(values[key] ?? 0));
    return high && low
      ? t("{label}: highest {high}, lowest {low}.", {
          label,
          high: `${high.label} ${cell(values, high.key)}`,
          low: `${low.label} ${cell(values, low.key)}`,
        })
      : t("{kind} with no data.", { kind: label });
  });
  return describeRows({
    title: t("Radar chart"),
    rowLabel,
    columns: metrics.map(({ key, label }) => ({ key, label })),
    rows: data.map(({ label, values }) => ({
      header: label,
      cells: metrics.map(({ key }) => cell(values, key)),
    })),
    summary:
      data.length === 0
        ? t("{kind} with no data.", { kind: t("Radar chart") })
        : [
            t("Radar chart of {what} across {measures}.", {
              what: listOf(data.map(({ label }) => label)),
              measures: plural(metrics.length, "measure"),
            }),
            ...details,
          ].join(" "),
    noun: "series",
    maxRows,
  });
}
