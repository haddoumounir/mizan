"use client";

import { isRate, type MetricQuery, type MetricResult, metricLabels } from "@workspace/contracts";
import { Grid } from "@workspace/ui/components/charts/grid";
import { Line, LineChart } from "@workspace/ui/components/charts/line-chart";
import { ChartTooltip } from "@workspace/ui/components/charts/tooltip";
import { XAxis } from "@workspace/ui/components/charts/x-axis";
import { YAxis } from "@workspace/ui/components/charts/y-axis";
import { KPIChange, KPIValue } from "@workspace/ui/components/dashboardblocks/kpi";
import {
  DataTable,
  DataTableBar,
  DataTableBody,
  DataTableCell,
  DataTableHead,
  DataTableHeader,
  DataTableRow,
} from "@workspace/ui/components/dashboardblocks/table";
import { formatCompact, formatDate, formatPercent } from "@workspace/ui/lib/dashboardblocks/format";
import { t, tl } from "@workspace/ui/lib/language";
import { formatMoneyCompact } from "@workspace/ui/lib/money";
import { ChartLegend } from "@/components/chart-legend";
import { metricChange, metricText } from "@/lib/words";

const now = "var(--chart-line-primary)";
const before = "var(--chart-foreground-muted)";
const groupLabels = {
  month: "Month",
  category: "Category",
  subcategory: "Subcategory",
  product: "Product",
  country: "Country",
  store: "Store",
};
/** "2026-01" is "Jan 2026", for every reader, whatever their time zone. */
const monthDate = (key: string) => new Date(`${key}-01T00:00`);

/** What came out of a query: the total, then each month or each group. */
export function MetricAnswer({ query, result }: { query: MetricQuery; result: MetricResult }) {
  const { metric, groupBy, compare } = query;
  const { total, rows, hidden } = result;
  const text = (value: unknown) => metricText(metric, typeof value === "number" ? value : null);
  const short = isRate(metric)
    ? (value: number) => formatPercent(value)
    : metric === "units"
      ? formatCompact
      : formatMoneyCompact;
  const share = !isRate(metric) && (total.value ?? 0) > 0;
  const largest = Math.max(...rows.map(({ value }) => value ?? 0), 0);
  const inOrder = groupBy === "month";

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div className="flex flex-wrap items-baseline gap-x-3">
          <KPIValue
            className="text-5xl"
            format={() => text(total.value)}
            value={total.value ?? 0}
          />
          {total.value !== null && total.before !== null && (
            <KPIChange
              changeType={isRate(metric) ? "points" : "percent"}
              comparison={compare === "year" ? t("a year earlier") : t("the period before")}
              goodDirection={metric === "discount" || metric === "returns" ? "down" : "up"}
              previous={isRate(metric) ? total.before * 100 : total.before}
              value={isRate(metric) ? total.value * 100 : total.value}
            />
          )}
        </div>
        {inOrder && compare && (
          <ChartLegend
            items={[
              { label: t("These months"), color: now },
              { label: t("A year earlier"), color: before },
            ]}
          />
        )}
      </div>
      {inOrder && rows.length > 1 && (
        <LineChart
          accessibility={{
            label: t("{value} by month", { value: tl(metricLabels[metric]) }),
            names: { value: t("Now"), before: t("Before") },
            formatValue: text,
          }}
          data={rows.map((row) => ({
            date: monthDate(row.key),
            value: row.value,
            before: row.before,
          }))}
          aspectRatio="auto"
          className="h-72 md:h-chart"
          margin={{ top: 12, right: 16, bottom: 36, left: 52 }}
        >
          <Grid horizontal />
          {compare && (
            <Line
              dataKey="before"
              fadeEdges={false}
              stroke={before}
              strokeDasharray="4 4"
              strokeWidth={2}
            />
          )}
          <Line dataKey="value" fadeEdges={false} stroke={now} strokeWidth={2} />
          <XAxis />
          <YAxis formatValue={short} />
          <ChartTooltip
            rows={(point) => [
              ...(compare
                ? [{ color: before, label: t("Before"), value: text(point.before) }]
                : []),
              { color: now, label: t("Now"), value: text(point.value) },
            ]}
          />
        </LineChart>
      )}
      {groupBy && rows.length > 0 && (
        <DataTable
          caption={t("{value} by {groupBy}", {
            value: tl(metricLabels[metric]),
            groupBy: tl(groupBy),
          })}
          density="compact"
        >
          <DataTableHeader>
            <DataTableRow>
              <DataTableHead>{tl(groupLabels[groupBy])}</DataTableHead>
              <DataTableHead align="end">{tl(metricLabels[metric])}</DataTableHead>
              {!inOrder && (
                <DataTableHead>
                  <span className="sr-only">{t("Bar")}</span>
                </DataTableHead>
              )}
              {share && !inOrder && <DataTableHead align="end">{t("Share")}</DataTableHead>}
              {compare && <DataTableHead align="end">{t("Before")}</DataTableHead>}
              {compare && <DataTableHead align="end">{t("Change")}</DataTableHead>}
            </DataTableRow>
          </DataTableHeader>
          <DataTableBody>
            {rows.map((row) => (
              <DataTableRow key={row.key} className="hover:bg-muted/50">
                <DataTableCell primary>
                  {inOrder ? formatDate(`${row.key}-01`, "month-year") : row.name}
                </DataTableCell>
                <DataTableCell align="end" className="font-medium">
                  {text(row.value)}
                </DataTableCell>
                {!inOrder && (
                  <DataTableCell className="w-1/4 min-w-24">
                    <DataTableBar value={row.value ?? 0} max={largest} />
                  </DataTableCell>
                )}
                {share && !inOrder && (
                  <DataTableCell align="end">
                    {formatPercent((row.value ?? 0) / (total.value ?? 1), {
                      minimumFractionDigits: 1,
                      maximumFractionDigits: 1,
                    })}
                  </DataTableCell>
                )}
                {compare && <DataTableCell align="end">{text(row.before)}</DataTableCell>}
                {compare && (
                  <DataTableCell align="end">
                    {metricChange(metric, row.value, row.before) ?? t("New")}
                  </DataTableCell>
                )}
              </DataTableRow>
            ))}
          </DataTableBody>
        </DataTable>
      )}
      {hidden > 0 && (
        <p className="text-sm text-muted-foreground">
          {hidden === 1
            ? t("1 more is not shown. The total counts it.")
            : t("{hidden} more are not shown. The total counts them.", { hidden })}
        </p>
      )}
    </div>
  );
}
