import { PageHeader } from "@workspace/app/components/page-header";
import { loadLanguage, pageTitle } from "@workspace/app/lib/language";
import { MetricQuery } from "@workspace/contracts";
import { t } from "@workspace/ui/lib/language";
import { NoSales } from "@/components/no-sales";
import { getFilterChoices, getSalesDays, requireCompany, runMetric } from "@/lib/session";
import { Explorer } from "./explorer";

export const generateMetadata = pageTitle("Explore");

/** What people see before they choose anything. */
const start = { metric: "profit", groupBy: "month", compare: "year" };
/** The first day of twelve whole months, the last of which may not be over. */
function firstOfTwelve(last: string) {
  const [year = 0, month = 0] = last.split("-").map(Number);
  return new Date(Date.UTC(year, month - 12, 1)).toISOString().slice(0, 10);
}

export default async function ExplorePage({ searchParams }: PageProps<"/explore">) {
  await loadLanguage();
  const { can } = await requireCompany();
  const [asked, days, choices] = await Promise.all([
    searchParams,
    getSalesDays(),
    getFilterChoices(),
  ]);
  const header = (
    <PageHeader
      title={t("Explore")}
      description={t("Look up any number about your sales, and download it as a table.")}
    />
  );
  if (!days) {
    return (
      <>
        {header}
        <NoSales canImport={can({ data: ["import"] }).success} />
      </>
    );
  }
  const usual = { from: firstOfTwelve(days.last), to: days.last };
  const { data, error } = MetricQuery.safeParse({
    ...usual,
    ...(Object.keys(asked).length ? asked : start),
  });
  const query = data ?? MetricQuery.parse({ ...usual, ...start });
  return (
    <>
      {header}
      <Explorer
        query={query}
        result={await runMetric(query)}
        choices={choices}
        days={days}
        problem={error?.issues[0]?.message}
      />
    </>
  );
}
