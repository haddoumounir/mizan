"use client";

import type { Overview, Totals } from "@workspace/contracts";
import { Card, CardContent } from "@workspace/ui/components/card";
import { ChartPanel1 } from "@workspace/ui/components/dashboardblocks/chart-panel/chart-panel-01";
import { DataTable2 } from "@workspace/ui/components/dashboardblocks/data-table/data-table-02";
import { Geo4 } from "@workspace/ui/components/dashboardblocks/geo/geo-04";
import { KPI5 } from "@workspace/ui/components/dashboardblocks/kpi/kpi-05";
import { formatCompact, formatDate } from "@workspace/ui/lib/dashboardblocks/format";

const comparison = "the period before";
const margin = (totals?: Totals | null) =>
  totals?.revenue ? (totals.profit / totals.revenue) * 100 : undefined;

export function OverviewCharts({ overview }: { overview: Overview }) {
  const { current, previous, profitOverTime, products, countries } = overview;
  return (
    <div className="flex flex-col gap-4">
      <KPI5
        metrics={[
          {
            key: "revenue",
            title: "Revenue",
            format: "compact",
            value: current.revenue,
            previous: previous?.revenue,
            comparison,
          },
          {
            key: "profit",
            title: "Gross profit",
            format: "compact",
            value: current.profit,
            previous: previous?.profit,
            comparison,
          },
          {
            key: "margin",
            title: "Margin",
            format: "percent",
            changeType: "points",
            value: margin(current),
            previous: margin(previous),
            comparison,
          },
          {
            key: "units",
            title: "Units sold",
            format: "compact",
            value: current.units,
            previous: previous?.units,
            comparison,
          },
        ]}
      />
      <ChartPanel1
        title="Gross profit"
        description="Sales minus what the goods cost, with returns taken off."
        comparison={comparison}
        previousLabel="Period before"
        showPrevious={previous !== null}
        formatter={formatCompact}
        data={profitOverTime.map(({ from, ...point }) => ({
          ...point,
          label: formatDate(from, "day"),
        }))}
      />
      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardContent>
            <DataTable2
              title="Best sellers"
              description="The products with the most revenue."
              rows={products}
            />
          </CardContent>
        </Card>
        <Geo4
          title="Revenue by country"
          description="Where the revenue came from."
          comparison={comparison}
          formatter={formatCompact}
          regions={countries.map(({ name, ...amounts }, index) => ({
            ...amounts,
            label: name,
            color: `var(--color-chart-${index + 1})`,
          }))}
        />
      </div>
    </div>
  );
}
