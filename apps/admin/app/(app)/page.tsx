import { PageHeader } from "@workspace/app/components/page-header";
import { ChartPanel1 } from "@workspace/ui/components/dashboardblocks/chart-panel/chart-panel-01";
import { KPI5 } from "@workspace/ui/components/dashboardblocks/kpi/kpi-05";
import { formatDate } from "@workspace/ui/lib/dashboardblocks/format";
import { getSiteOverview, requireSiteAdmin } from "@/lib/session";

export default async function OverviewPage() {
  await requireSiteAdmin();
  const { accounts, companies, newAccounts, newCompanies, newAccountsPerDay } =
    await getSiteOverview();
  const metric = (title: string, amounts: { current: number; previous: number }, vs: string) => ({
    key: title,
    title,
    value: amounts.current,
    previous: amounts.previous,
    comparison: vs,
  });
  return (
    <>
      <PageHeader
        title="Overview"
        description="How Mizan is used. What companies keep in it stays private to them."
      />
      <div className="flex flex-col gap-4">
        <KPI5
          metrics={[
            metric("Accounts", accounts, "30 days ago"),
            metric("Companies", companies, "30 days ago"),
            metric("New accounts, 30 days", newAccounts, "the 30 days before"),
            metric("New companies, 30 days", newCompanies, "the 30 days before"),
          ]}
        />
        <ChartPanel1
          title="New accounts"
          description="Per day, over the last 30 days."
          comparison="the 30 days before"
          currentLabel="Last 30 days"
          previousLabel="30 days before"
          data={newAccountsPerDay.map(({ from, ...point }) => ({
            ...point,
            label: formatDate(from, "day"),
          }))}
        />
      </div>
    </>
  );
}
