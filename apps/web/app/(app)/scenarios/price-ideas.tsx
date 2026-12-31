import { firstTest, type OverviewQuery, type PriceIdea, simulate } from "@workspace/contracts";
import { buttonVariants } from "@workspace/ui/components/button";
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
import { formatPercent, formatSigned } from "@workspace/ui/lib/dashboardblocks/format";
import { t } from "@workspace/ui/lib/language";
import { formatMoney } from "@workspace/ui/lib/money";
import Link from "next/link";
import { toSearch } from "@/lib/sales-query";

const oneDecimal = { maximumFractionDigits: 1 };
const percent = (value: number) => formatPercent(value, oneDecimal);

/** Where to start: the same small price rise, tried on every product. */
export function PriceIdeas({ ideas, query }: { ideas: PriceIdea[]; query: OverviewQuery }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("Which price to test first?")}</CardTitle>
        <CardDescription>
          {t(
            "The products that would earn most from a price {price} higher, if customers buy {share} less for each 1% they pay more. That share is a guess, the sales you can lose are not.",
            {
              price: percent(firstTest.price / 100),
              share: percent(firstTest.sensitivity / 100),
            },
          )}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <DataTable caption={t("Which price to test first?")}>
          <DataTableHeader>
            <DataTableRow>
              <DataTableHead>{t("Product")}</DataTableHead>
              <DataTableHead align="end">{t("Extra gross profit")}</DataTableHead>
              <DataTableHead align="end">{t("Sales you can lose")}</DataTableHead>
              <DataTableHead align="end">{t("Margin")}</DataTableHead>
              <DataTableHead>
                <span className="sr-only">{t("Actions")}</span>
              </DataTableHead>
            </DataTableRow>
          </DataTableHeader>
          <DataTableBody>
            {ideas.map(({ product, name, ...current }) => {
              const { breakEven, cases } = simulate({ current, discount: 0 }, firstTest);
              return (
                <DataTableRow key={product}>
                  <DataTableCell primary>{name}</DataTableCell>
                  <DataTableCell align="end" className="font-medium">
                    {formatSigned(Math.round(cases.middle.profit - current.profit), formatMoney)}
                  </DataTableCell>
                  <DataTableCell align="end">{percent(Math.abs(breakEven ?? 0))}</DataTableCell>
                  <DataTableCell align="end">
                    {percent(current.profit / current.revenue)}
                  </DataTableCell>
                  <DataTableCell align="end">
                    <Link
                      href={`/scenarios?${toSearch({ ...query, product })}`}
                      aria-label={t("Test the price of {name}", { name })}
                      className={buttonVariants({ variant: "outline", size: "sm" })}
                    >
                      {t("Test it")}
                    </Link>
                  </DataTableCell>
                </DataTableRow>
              );
            })}
          </DataTableBody>
        </DataTable>
      </CardContent>
    </Card>
  );
}
