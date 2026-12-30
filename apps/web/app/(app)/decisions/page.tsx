import { PageHeader } from "@workspace/app/components/page-header";
import { buttonVariants } from "@workspace/ui/components/button";
import { Card, CardContent } from "@workspace/ui/components/card";
import {
  DataTable,
  DataTableBody,
  DataTableCell,
  DataTableHead,
  DataTableHeader,
  DataTableRow,
} from "@workspace/ui/components/dashboardblocks/table";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty";
import { formatDay, formatSigned } from "@workspace/ui/lib/dashboardblocks/format";
import { formatMoney } from "@workspace/ui/lib/money";
import type { Metadata } from "next";
import Link from "next/link";
import { DecisionStatusLabel } from "@/components/decision-status-label";
import { listDecisions, requireCompany } from "@/lib/session";

export const metadata: Metadata = { title: "Decisions" };

export default async function DecisionsPage() {
  await requireCompany();
  const decisions = await listDecisions();
  return (
    <>
      <PageHeader
        title="Decisions"
        description="What your company decided to change, on which numbers, and who approved it."
      />
      {decisions.length ? (
        <Card>
          <CardContent>
            <DataTable caption="Decisions">
              <DataTableHeader>
                <DataTableRow>
                  <DataTableHead>Decision</DataTableHead>
                  <DataTableHead>Status</DataTableHead>
                  <DataTableHead align="end">Expected change in profit</DataTableHead>
                  <DataTableHead align="end">Last change</DataTableHead>
                </DataTableRow>
              </DataTableHeader>
              <DataTableBody>
                {decisions.map(({ id, title, status, updatedAt, scenario }) => (
                  <DataTableRow key={id}>
                    <DataTableCell primary>
                      <Link
                        href={`/decisions/${id}`}
                        className="font-medium underline-offset-4 hover:underline"
                      >
                        {title}
                      </Link>
                    </DataTableCell>
                    <DataTableCell>
                      <DecisionStatusLabel status={status} />
                    </DataTableCell>
                    <DataTableCell align="end">
                      {formatSigned(
                        Math.round(
                          scenario.result.cases.middle.profit - scenario.baseline.current.profit,
                        ),
                        formatMoney,
                      )}
                    </DataTableCell>
                    <DataTableCell align="end">{formatDay(updatedAt, new Date())}</DataTableCell>
                  </DataTableRow>
                ))}
              </DataTableBody>
            </DataTable>
          </CardContent>
        </Card>
      ) : (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>No decisions yet</EmptyTitle>
            <EmptyDescription>
              Try a change in Scenarios, save it, then choose “Write decision”.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Link href="/scenarios" className={buttonVariants()}>
              Open scenarios
            </Link>
          </EmptyContent>
        </Empty>
      )}
    </>
  );
}
