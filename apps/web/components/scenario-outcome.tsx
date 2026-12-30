"use client";

import {
  breakEvenText,
  caseLabels,
  caseNames,
  type ScenarioBaseline,
  type ScenarioResult,
} from "@workspace/contracts";
import { BreakEvenChart } from "@workspace/ui/components/break-even-chart";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { ChartPanelKey } from "@workspace/ui/components/dashboardblocks/chart-panel";
import {
  DataTable,
  DataTableBody,
  DataTableCell,
  DataTableHead,
  DataTableHeader,
  DataTableRow,
} from "@workspace/ui/components/dashboardblocks/table";
import { formatCount, formatSigned } from "@workspace/ui/lib/dashboardblocks/format";
import { formatMoney } from "@workspace/ui/lib/money";
import { useState } from "react";

export const caseColors = {
  low: "var(--color-chart-1)",
  middle: "var(--color-chart-3)",
  high: "var(--color-chart-5)",
};
const gain = (value: number) => formatSigned(Math.round(value), formatMoney);

/** What a scenario does to profit: the break-even point, and the three ways customers may react. */
export function ScenarioOutcome({
  baseline: { current },
  result,
}: {
  baseline: Pick<ScenarioBaseline, "current">;
  result: ScenarioResult;
}) {
  const { breakEven, cases } = result;
  const [hovered, setHovered] = useState<string | null>(null);
  return (
    <Card>
      <CardHeader>
        <CardTitle>{breakEvenText(result)}</CardTitle>
        <CardDescription>
          This break-even point needs no guess about customers. The three cases below do.
        </CardDescription>
      </CardHeader>
      <CardContent className="@container flex flex-col gap-4">
        <BreakEvenChart
          current={current}
          breakEven={breakEven}
          hovered={hovered}
          onHoverChange={setHovered}
          cases={caseNames.map((name) => ({
            label: caseLabels[name],
            color: caseColors[name],
            ...cases[name],
          }))}
        />
        <DataTable caption="Today and each case">
          <DataTableHeader>
            <DataTableRow>
              <DataTableHead>Case</DataTableHead>
              <DataTableHead align="end">Change</DataTableHead>
              <DataTableHead align="end">Gross profit</DataTableHead>
              <DataTableHead align="end">Units</DataTableHead>
              <DataTableHead align="end">Revenue</DataTableHead>
            </DataTableRow>
          </DataTableHeader>
          <DataTableBody>
            <DataTableRow>
              <DataTableCell primary>Today</DataTableCell>
              <DataTableCell align="end">{formatMoney(0)}</DataTableCell>
              <DataTableCell align="end">{formatMoney(Math.round(current.profit))}</DataTableCell>
              <DataTableCell align="end">{formatCount(Math.round(current.units))}</DataTableCell>
              <DataTableCell align="end">{formatMoney(Math.round(current.revenue))}</DataTableCell>
            </DataTableRow>
            {caseNames.map((name) => {
              const { units, revenue, profit } = cases[name];
              return (
                <DataTableRow
                  key={name}
                  className="data-highlighted:bg-muted/50"
                  highlighted={hovered === caseLabels[name]}
                  onMouseEnter={() => setHovered(caseLabels[name])}
                  onMouseLeave={() => setHovered(null)}
                >
                  <DataTableCell primary>
                    <span className="flex items-center gap-2">
                      <ChartPanelKey color={caseColors[name]} />
                      {caseLabels[name]}
                    </span>
                  </DataTableCell>
                  <DataTableCell align="end" className="font-medium">
                    {gain(profit - current.profit)}
                  </DataTableCell>
                  <DataTableCell align="end">{formatMoney(Math.round(profit))}</DataTableCell>
                  <DataTableCell align="end">{formatCount(Math.round(units))}</DataTableCell>
                  <DataTableCell align="end">{formatMoney(Math.round(revenue))}</DataTableCell>
                </DataTableRow>
              );
            })}
          </DataTableBody>
        </DataTable>
      </CardContent>
    </Card>
  );
}
