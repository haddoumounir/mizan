"use client";

import { api } from "@workspace/app/lib/api";
import { useSubmit } from "@workspace/app/lib/use-submit";
import type { Decision, SalesDays, Totals } from "@workspace/contracts";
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
import { DatePicker } from "@workspace/ui/components/date-picker";
import { Field, FieldError } from "@workspace/ui/components/field";
import { formatCount, formatDateRange } from "@workspace/ui/lib/dashboardblocks/format";
import { t } from "@workspace/ui/lib/language";
import { formatMoney, formatUnitMoney } from "@workspace/ui/lib/money";
import { outcomeText } from "@/lib/words";

const oneYear = 365 * 86_400_000;
const whole = (value: number) => formatMoney(Math.round(value));
const rows = [
  { key: "profit", label: "Gross profit", write: whole },
  { key: "revenue", label: "Revenue", write: whole },
  { key: "units", label: "Units", write: (value: number) => formatCount(Math.round(value)) },
] as const;

/** Follows an approved change: what was expected, and what the sales say happened. */
export function DecisionOutcome({
  decision: { id, version, startedOn, outcome },
  days,
  canWrite,
}: {
  decision: Pick<Decision, "id" | "version" | "startedOn" | "outcome">;
  days: NonNullable<SalesDays>;
  canWrite: boolean;
}) {
  const { pending, error, submit } = useSubmit();
  const words = outcome && outcomeText(outcome);
  // The average price shows whether the change really reached the customers.
  const price = ({ revenue, units }: Totals) =>
    units > 0 ? formatUnitMoney(revenue / units) : "–";
  return (
    <Card>
      <CardHeader>
        <CardTitle>{words?.title ?? t("Did it work?")}</CardTitle>
        <CardDescription>
          {words?.text ??
            (startedOn
              ? t(
                  "There is nothing to compare yet. Mizan needs sales from before and after this day.",
                )
              : t(
                  "Enter the first day of the change, and Mizan compares it with what you expected.",
                ))}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {canWrite && (
          <Field className="max-w-xs" aria-busy={pending}>
            <DatePicker
              id="started-on"
              label={t("First day of the change")}
              value={startedOn ?? undefined}
              first={days.first}
              last={new Date(Date.parse(days.last) + oneYear).toISOString().slice(0, 10)}
              defaultMonth={days.last}
              onValueChange={(day) =>
                submit(() =>
                  api("POST", `/decisions/${id}/start`, { body: { version, startedOn: day } }),
                )
              }
            />
            <FieldError>{error}</FieldError>
          </Field>
        )}
        {outcome && startedOn && (
          <>
            <DataTable caption={t("What was expected, and what happened")}>
              <DataTableHeader>
                <DataTableRow>
                  <DataTableHead>
                    {formatDateRange(
                      { start: new Date(startedOn), end: new Date(outcome.to) },
                      { year: true },
                    )}
                  </DataTableHead>
                  <DataTableHead align="end">{t("Without the change")}</DataTableHead>
                  <DataTableHead align="end">{t("Expected")}</DataTableHead>
                  <DataTableHead align="end">{t("What happened")}</DataTableHead>
                </DataTableRow>
              </DataTableHeader>
              <DataTableBody>
                {rows.map(({ key, label, write }) => (
                  <DataTableRow key={key}>
                    <DataTableCell primary>{t(label)}</DataTableCell>
                    <DataTableCell align="end">{write(outcome.without[key])}</DataTableCell>
                    <DataTableCell align="end">{write(outcome.expected[key])}</DataTableCell>
                    <DataTableCell align="end" className="font-medium">
                      {write(outcome.actual[key])}
                    </DataTableCell>
                  </DataTableRow>
                ))}
                <DataTableRow>
                  <DataTableCell primary>{t("Average price per unit")}</DataTableCell>
                  <DataTableCell align="end">{price(outcome.without)}</DataTableCell>
                  <DataTableCell align="end">{price(outcome.expected)}</DataTableCell>
                  <DataTableCell align="end" className="font-medium">
                    {price(outcome.actual)}
                  </DataTableCell>
                </DataTableRow>
              </DataTableBody>
            </DataTable>
            <p className="max-w-prose text-sm text-muted-foreground">
              {outcome.bySeason
                ? t(
                    "“Without the change” is an estimate: the same days last year, with the growth, prices and costs of the 13 weeks before the change.",
                  )
                : t(
                    "“Without the change” is an estimate from the weeks before the change. It knows no seasons, because there is no full year of sales before it.",
                  )}{" "}
              {t("Other things change profit too, so this is a sign and not proof.")}
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
