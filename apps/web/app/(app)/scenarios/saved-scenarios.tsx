"use client";

import { ConfirmButton } from "@workspace/app/components/confirm-button";
import { SubmitButton } from "@workspace/app/components/submit-button";
import { api } from "@workspace/app/lib/api";
import { useSubmit } from "@workspace/app/lib/use-submit";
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
import { FieldError } from "@workspace/ui/components/field";
import {
  formatCount,
  formatDateRange,
  formatPercent,
  formatSigned,
} from "@workspace/ui/lib/dashboardblocks/format";
import { useRouter } from "next/navigation";
import { z } from "zod";

const gain = (value: number) => formatSigned(Math.round(value), formatCount);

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
                      <Actions id={id} name={name} />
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

function Actions({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const { pending, error, submit } = useSubmit();
  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex justify-end gap-2">
        <SubmitButton
          type="button"
          size="sm"
          variant="outline"
          pending={pending}
          onClick={() =>
            submit(
              () =>
                api("POST", "/decisions", {
                  body: { scenarioId: id },
                  answer: z.object({ id: z.uuid() }),
                }),
              ({ data }) => data && router.push(`/decisions/${data.id}`),
            )
          }
        >
          Write decision
        </SubmitButton>
        <ConfirmButton
          label="Delete"
          size="sm"
          title={`Delete “${name}”?`}
          description="The scenario and its numbers are gone for good. Sales are not touched."
          request={() => api("DELETE", `/scenarios/${id}`)}
        />
      </div>
      <FieldError>{error}</FieldError>
    </div>
  );
}
