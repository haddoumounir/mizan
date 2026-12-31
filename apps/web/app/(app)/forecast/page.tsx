import { PageHeader } from "@workspace/app/components/page-header";
import { loadLanguage, pageTitle } from "@workspace/app/lib/language";
import { ForecastQuery } from "@workspace/contracts";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@workspace/ui/components/empty";
import { t, tl } from "@workspace/ui/lib/language";
import { NoSales } from "@/components/no-sales";
import { SalesFilters } from "@/components/sales-filters";
import { getFilterChoices, getForecast, getSalesDays, requireCompany } from "@/lib/session";
import { ForecastReport } from "./forecast-report";
import { MetricChoice } from "./metric-choice";

export const generateMetadata = pageTitle("Forecast");

const problems = {
  short: {
    title: "Not enough weeks yet",
    text: "A forecast needs at least half a year of sales. Choose other filters, or import older sales.",
  },
  down: {
    title: "The forecast could not be made",
    text: "The forecast service does not answer. Try again in a minute. Everything else still works.",
  },
  off: {
    title: "Forecasts are turned off",
    text: "This Mizan runs without the forecast service.",
  },
};

export default async function ForecastPage({ searchParams }: PageProps<"/forecast">) {
  await loadLanguage();
  const { can } = await requireCompany();
  const query = ForecastQuery.safeParse(await searchParams).data ?? ForecastQuery.parse({});
  const [days, choices, reply] = await Promise.all([
    getSalesDays(),
    getFilterChoices(),
    getForecast(query),
  ]);
  return (
    <>
      <PageHeader
        title={t("Forecast")}
        description={t("The next 13 weeks, and how wrong forecasts like this one were before.")}
      />
      {days ? (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <MetricChoice query={query} />
            <SalesFilters query={query} choices={choices} />
          </div>
          {reply.status === "ready" ? (
            <ForecastReport metric={query.metric} forecast={reply.forecast} />
          ) : (
            <Empty className="border">
              <EmptyHeader>
                <EmptyTitle>{tl(problems[reply.status].title)}</EmptyTitle>
                <EmptyDescription>{tl(problems[reply.status].text)}</EmptyDescription>
              </EmptyHeader>
            </Empty>
          )}
        </>
      ) : (
        <NoSales canImport={can({ data: ["import"] }).success} />
      )}
    </>
  );
}
