import { PageHeader } from "@workspace/app/components/page-header";
import { loadLanguage, pageTitle } from "@workspace/app/lib/language";
import { canSimulate, OverviewQuery } from "@workspace/contracts";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@workspace/ui/components/empty";
import { t } from "@workspace/ui/lib/language";
import { NoSales } from "@/components/no-sales";
import { SalesFilters } from "@/components/sales-filters";
import {
  getFilterChoices,
  getProfitChange,
  listPriceIdeas,
  listScenarios,
  requireCompany,
} from "@/lib/session";
import { PriceIdeas } from "./price-ideas";
import { SavedScenarios } from "./saved-scenarios";
import { Simulator } from "./simulator";

export const generateMetadata = pageTitle("Scenarios");

export default async function ScenariosPage({ searchParams }: PageProps<"/scenarios">) {
  await loadLanguage();
  const { can } = await requireCompany();
  const query = OverviewQuery.safeParse(await searchParams).data ?? OverviewQuery.parse({});
  const [sales, choices, scenarios, ideas] = await Promise.all([
    getProfitChange({ ...query, by: "subcategory" }),
    getFilterChoices(),
    listScenarios(),
    listPriceIdeas(query),
  ]);
  const canWrite = can({ decision: ["write"] }).success;
  return (
    <>
      <PageHeader
        title={t("Scenarios")}
        description={t(
          "Try a new price, cost or discount, and see what it would do to gross profit.",
        )}
      />
      {sales ? (
        <>
          <SalesFilters query={query} choices={choices} lastDay={sales.to} />
          {canSimulate(sales) ? (
            <Simulator sales={sales} query={query} canSave={canWrite} />
          ) : (
            <Empty className="border">
              <EmptyHeader>
                <EmptyTitle>{t("Nothing was sold here")}</EmptyTitle>
                <EmptyDescription>{t("Choose a longer period or other filters.")}</EmptyDescription>
              </EmptyHeader>
            </Empty>
          )}
        </>
      ) : (
        <NoSales canImport={can({ data: ["import"] }).success} />
      )}
      {ideas.length > 1 && <PriceIdeas ideas={ideas} query={query} />}
      {scenarios.length > 0 && <SavedScenarios scenarios={scenarios} canWrite={canWrite} />}
    </>
  );
}
