import { PageHeader } from "@workspace/app/components/page-header";
import { loadLanguage, pageTitle } from "@workspace/app/lib/language";
import { t } from "@workspace/ui/lib/language";
import { NoSales } from "@/components/no-sales";
import { getQuestions, getSalesDays, requireCompany } from "@/lib/session";
import { Conversation } from "./conversation";

export const generateMetadata = pageTitle("Ask");

export default async function AskPage() {
  await loadLanguage();
  const { can } = await requireCompany();
  const [days, asked] = await Promise.all([getSalesDays(), getQuestions()]);
  return (
    <>
      <PageHeader
        title={t("Ask")}
        description={t(
          "Ask about your sales in your own words. Every number in an answer opens the query it came from.",
        )}
      />
      {days || asked.questions.length ? (
        <Conversation {...asked} canAsk={asked.canAsk && days !== null} />
      ) : (
        <NoSales canImport={can({ data: ["import"] }).success} />
      )}
    </>
  );
}
