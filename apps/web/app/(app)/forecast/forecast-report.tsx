"use client";

import {
  type Forecast,
  type ForecastMethod,
  type ForecastMetric,
  metricLabels,
} from "@workspace/contracts";
import { Band } from "@workspace/ui/components/charts/band";
import { Grid } from "@workspace/ui/components/charts/grid";
import { Line, LineChart } from "@workspace/ui/components/charts/line-chart";
import { ChartTooltip } from "@workspace/ui/components/charts/tooltip";
import { XAxis } from "@workspace/ui/components/charts/x-axis";
import { YAxis } from "@workspace/ui/components/charts/y-axis";
import { KPIChange, KPIValue } from "@workspace/ui/components/dashboardblocks/kpi";
import {
  DataTable,
  DataTableBody,
  DataTableCell,
  DataTableHead,
  DataTableHeader,
  DataTableRow,
} from "@workspace/ui/components/dashboardblocks/table";
import { formatCompact, formatDay, formatPercent } from "@workspace/ui/lib/dashboardblocks/format";
import { t, tl } from "@workspace/ui/lib/language";
import { formatMoneyCompact } from "@workspace/ui/lib/money";
import { ChartLegend } from "@/components/chart-legend";
import { QuestionCard } from "@/components/question-card";
import { metricText } from "@/lib/words";

const line = "var(--chart-line-primary)";
const day = (date: string) => new Date(`${date}T00:00`);
const total = (weeks: { value: number }[]) => weeks.reduce((sum, { value }) => sum + value, 0);
/** A year, so that the same season is on the chart twice. */
const shown = 52;

const methods: Record<ForecastMethod, string> = {
  last_year: "the same weeks last year",
  last_year_with_growth: "last year's season, with the growth of the last 13 weeks",
  last_year_with_recent_growth: "last year's season, with the growth of the last 4 weeks",
  recent: "the average of the last 8 weeks",
  combined: "last year's season and the last 8 weeks, half each",
};
const share = (value: number | null) =>
  value === null ? "–" : formatPercent(value, { maximumFractionDigits: 1 });

export function ForecastReport({
  metric,
  forecast,
}: {
  metric: ForecastMetric;
  forecast: Forecast;
}) {
  const { past, next, method, baseline, error, baselineError, coverage, testedWeeks } = forecast;
  const text = (value: unknown) => metricText(metric, typeof value === "number" ? value : null);
  const short = metric === "units" ? formatCompact : formatMoneyCompact;
  const visible = past.slice(-shown);
  const sameWeeksBefore = past.slice(-52, -52 + next.length);
  const beaten = method !== baseline;

  return (
    <div className="grid items-start gap-4 xl:grid-cols-3">
      <QuestionCard
        className="xl:col-span-2"
        title={t("{value}, next 13 weeks", { value: tl(metricLabels[metric]) })}
        question={t("What can you expect if things go on as they did?")}
      >
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <div className="flex flex-wrap items-baseline gap-x-3">
            <KPIValue className="text-5xl" format={short} value={total(next)} />
            {past.length >= 52 && (
              <KPIChange
                comparison={t("the same weeks last year")}
                previous={total(sameWeeksBefore)}
                value={total(next)}
              />
            )}
          </div>
          <ChartLegend
            items={[
              { label: t("Each week, then the forecast"), color: line },
              {
                label: t("8 of 10 weeks"),
                color: "color-mix(in oklch, var(--chart-line-primary) 30%, transparent)",
              },
            ]}
          />
        </div>
        <LineChart
          accessibility={{
            label: t("{value} by week, with a forecast", { value: tl(metricLabels[metric]) }),
            names: {
              value: tl(metricLabels[metric]),
              expected: t("Forecast"),
              low: t("Low"),
              high: t("High"),
            },
            formatValue: text,
            table: "toggle",
          }}
          data={[
            ...visible.map(({ to, value }, index) => ({
              date: day(to),
              value,
              // The forecast and its band start from the last week that is known.
              expected: index === visible.length - 1 ? value : null,
              low: index === visible.length - 1 ? value : null,
              high: index === visible.length - 1 ? value : null,
            })),
            ...next.map(({ to, value, low, high }) => ({
              ...{ date: day(to), value: null, expected: value, low, high },
            })),
          ]}
          aspectRatio="auto"
          className="h-80 md:h-chart xl:min-h-96"
          margin={{ top: 12, right: 16, bottom: 36, left: 52 }}
        >
          <Grid horizontal />
          <Band
            lowerKey="low"
            upperKey="high"
            fill={line}
            fillOpacity={0.18}
            lowerStroke={false}
            upperStroke={false}
            showInTooltip={false}
          />
          <Line dataKey="value" fadeEdges={false} stroke={line} strokeWidth={2} />
          <Line
            dataKey="expected"
            fadeEdges={false}
            stroke={line}
            strokeDasharray="4 4"
            strokeWidth={2}
          />
          <XAxis />
          <YAxis formatValue={short} />
          <ChartTooltip
            rows={(week) => [
              {
                color: line,
                label: tl(metricLabels[metric]),
                value: text(week.value ?? week.expected),
              },
              ...(week.value === null
                ? [
                    {
                      color: "var(--chart-foreground-muted)",
                      label: t("8 of 10 weeks"),
                      value: t("{low} to {high}", { low: text(week.low), high: text(week.high) }),
                    },
                  ]
                : []),
            ]}
          />
        </LineChart>
      </QuestionCard>
      <QuestionCard
        title={t("How far to trust it")}
        question={t("Tested on past weeks it had not seen.")}
      >
        <dl className="flex flex-col gap-4">
          {[
            {
              name: t("Average miss"),
              value: share(error),
              note: beaten
                ? t("The simplest guess, {value}, would have missed by {baselineError}.", {
                    value: tl(methods[baseline]),
                    baselineError: share(baselineError),
                  })
                : t("Nothing did better than the simplest guess, so the simplest guess is shown."),
            },
            {
              name: t("Weeks inside the band"),
              value: share(coverage),
              note: t("It aims for 80%. Far below that, the band is too narrow."),
            },
          ].map(({ name, value, note }) => (
            <div key={name} className="flex flex-col gap-0.5 border-b pb-4">
              <dt className="text-sm text-muted-foreground">{name}</dt>
              <dd className="text-3xl font-light tabular-nums">{value}</dd>
              <dd className="text-sm text-muted-foreground">{note}</dd>
            </div>
          ))}
        </dl>
        <p className="text-sm">
          {t("This forecast is {method}.", { method: tl(methods[method]) })}{" "}
          {beaten && `${t("It was the best of five methods on earlier weeks.")} `}
          {t("The miss was measured on {testedWeeks} later forecasts of a week.", { testedWeeks })}
        </p>
        <p className="text-sm text-muted-foreground">
          {t(
            "It only knows your past sales. New prices, a closed store or growth that stops are not in it. Try those in Scenarios.",
          )}
        </p>
      </QuestionCard>
      <QuestionCard
        className="xl:col-span-3"
        title={t("Week by week")}
        question={t("What to compare with once the weeks are over.")}
      >
        <DataTable caption={t("Forecast by week")} density="compact">
          <DataTableHeader>
            <DataTableRow>
              <DataTableHead>{t("Week ending")}</DataTableHead>
              <DataTableHead align="end">{t("Expected")}</DataTableHead>
              <DataTableHead align="end">{t("Low")}</DataTableHead>
              <DataTableHead align="end">{t("High")}</DataTableHead>
              {past.length >= 52 && <DataTableHead align="end">{t("Last year")}</DataTableHead>}
            </DataTableRow>
          </DataTableHeader>
          <DataTableBody>
            {next.map(({ to, value, low, high }, index) => (
              <DataTableRow key={to} className="hover:bg-muted/50">
                <DataTableCell primary>{formatDay(to)}</DataTableCell>
                <DataTableCell align="end" className="font-medium">
                  {text(value)}
                </DataTableCell>
                <DataTableCell align="end">{text(low)}</DataTableCell>
                <DataTableCell align="end">{text(high)}</DataTableCell>
                {past.length >= 52 && (
                  <DataTableCell align="end">{text(sameWeeksBefore[index]?.value)}</DataTableCell>
                )}
              </DataTableRow>
            ))}
          </DataTableBody>
        </DataTable>
      </QuestionCard>
    </div>
  );
}
