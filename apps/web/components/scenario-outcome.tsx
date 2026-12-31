"use client";

import {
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
import { t, tl } from "@workspace/ui/lib/language";
import { formatMoney } from "@workspace/ui/lib/money";
import { useState } from "react";
import { breakEvenText, profitLabel } from "@/lib/words";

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
  const { breakEven, cases, saved = 0 } = result;
  const [hovered, setHovered] = useState<string | null>(null);
  return (
    <Card>
      <CardHeader>
        <CardTitle>{breakEvenText(result)}</CardTitle>
        <CardDescription>
          {t("This break-even point needs no guess about customers. The three cases below do.")}
        </CardDescription>
      </CardHeader>
      <CardContent className="@container flex flex-col gap-4">
        <BreakEvenChart
          current={current}
          breakEven={breakEven}
          saved={saved}
          hovered={hovered}
          onHoverChange={setHovered}
          cases={caseNames.map((name) => ({
            label: tl(caseLabels[name]),
            color: caseColors[name],
            ...cases[name],
          }))}
        />
        <DataTable caption={t("Today and each case")}>
          <DataTableHeader>
            <DataTableRow>
              <DataTableHead>{t("Case")}</DataTableHead>
              <DataTableHead align="end">{t("Change")}</DataTableHead>
              <DataTableHead align="end">{profitLabel(result)}</DataTableHead>
              <DataTableHead align="end">{t("Units")}</DataTableHead>
              <DataTableHead align="end">{t("Revenue")}</DataTableHead>
            </DataTableRow>
          </DataTableHeader>
          <DataTableBody>
            <DataTableRow>
              <DataTableCell primary>{t("Today")}</DataTableCell>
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
                  highlighted={hovered === tl(caseLabels[name])}
                  onMouseEnter={() => setHovered(tl(caseLabels[name]))}
                  onMouseLeave={() => setHovered(null)}
                >
                  <DataTableCell primary>
                    <span className="flex items-center gap-2">
                      <ChartPanelKey color={caseColors[name]} />
                      {tl(caseLabels[name])}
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
