"use client";

import { ConfirmButton } from "@workspace/app/components/confirm-button";
import { api } from "@workspace/app/lib/api";
import { caseLabels, caseNames, type Scenario, scenarioScope } from "@workspace/contracts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import {
  DataTable,
  DataTableBody,
  DataTableCell,
  DataTableHead,
  DataTableHeader,
  DataTableRow,
} from "@workspace/ui/components/dashboardblocks/table";
import {
  formatDateRange,
  formatPercent,
  formatSigned,
} from "@workspace/ui/lib/dashboardblocks/format";
import { formatMoney } from "@workspace/ui/lib/money";
import { WriteDecisionButton } from "./write-decision-button";

const gain = (value: number) => formatSigned(Math.round(value), formatMoney);

/** Every saved scenario on its own row, so that their profits can be read side by side. */
export function SavedScenarios({
  scenarios,
  canWrite,
}: {
  scenarios: Scenario[];
  canWrite: boolean;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Saved scenarios</CardTitle>
        <CardDescription>
          Side by side, with the numbers from the day they were saved. The last three columns say
          how much gross profit would change.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <DataTable caption="Saved scenarios">
          <DataTableHeader>
            <DataTableRow>
              <DataTableHead>Scenario</DataTableHead>
              <DataTableHead align="end">Break-even units</DataTableHead>
              {caseNames.map((name) => (
                <DataTableHead key={name} align="end">
                  {caseLabels[name]}
                </DataTableHead>
              ))}
              {canWrite && (
                <DataTableHead>
                  <span className="sr-only">Actions</span>
                </DataTableHead>
              )}
            </DataTableRow>
          </DataTableHeader>
          <DataTableBody>
            {scenarios.map((scenario) => {
              const { id, name, baseline, result } = scenario;
              const period = { start: new Date(baseline.from), end: new Date(baseline.to) };
              return (
                <DataTableRow key={id}>
                  <DataTableCell primary>
                    <div className="flex min-w-48 flex-col">
                      <span className="font-medium">{name}</span>
                      <span className="text-xs text-muted-foreground">
                        {scenarioScope(scenario)}, {formatDateRange(period, { year: true })}
                      </span>
                    </div>
                  </DataTableCell>
                  <DataTableCell align="end">
                    {result.breakEven === null
                      ? "None"
                      : formatSigned(result.breakEven, (value) =>
                          formatPercent(value, { maximumFractionDigits: 1 }),
                        )}
                  </DataTableCell>
                  {caseNames.map((name) => (
                    <DataTableCell key={name} align="end">
                      {gain(result.cases[name].profit - baseline.current.profit)}
                    </DataTableCell>
                  ))}
                  {canWrite && (
                    <DataTableCell align="end">
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <WriteDecisionButton scenarioId={id} variant="outline" />
                        <ConfirmButton
                          label="Delete"
                          size="sm"
                          title={`Delete “${name}”?`}
                          description="The scenario and its numbers are gone for good. Sales are not touched."
                          request={() => api("DELETE", `/scenarios/${id}`)}
                        />
                      </div>
                    </DataTableCell>
                  )}
                </DataTableRow>
              );
            })}
          </DataTableBody>
        </DataTable>
      </CardContent>
    </Card>
  );
}
