import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@workspace/ui/components/empty";
import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { roleNames } from "@/lib/roles";
import { requireCompany } from "@/lib/session";

export const metadata: Metadata = { title: "Overview" };

export default async function OverviewPage() {
  const { company, role, can } = await requireCompany();
  return (
    <>
      <PageHeader title={company.name} description={`You are signed in as ${roleNames[role]}.`} />
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>No sales data yet</EmptyTitle>
          <EmptyDescription>
            {can({ data: ["import"] }).success
              ? "You will import your sales here. That part is being built next."
              : "An admin or analyst will import your company's sales here."}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    </>
  );
}
