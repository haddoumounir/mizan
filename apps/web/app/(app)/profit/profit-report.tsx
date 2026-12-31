"use client";

import type {
  Overview,
  ProfitChange,
  ProfitChangeQuery,
  ProfitParts,
  SplitBy,
} from "@workspace/contracts";
import { KPIChange, KPIValue } from "@workspace/ui/components/dashboardblocks/kpi";
import { type LinkComponent, LinkProvider } from "@workspace/ui/components/dashboardblocks/link";
import {
  DataTable,
  DataTableBody,
  DataTableCell,
  DataTableHead,
  DataTableHeader,
  DataTableRow,
  DataTableRowHead,
  DataTableRowLink,
} from "@workspace/ui/components/dashboardblocks/table";
import { ScrollArea } from "@workspace/ui/components/scroll-area";
import { ToggleGroup, ToggleGroupItem } from "@workspace/ui/components/toggle-group";
import { formatDateRange, formatSigned } from "@workspace/ui/lib/dashboardblocks/format";
import { t, tl } from "@workspace/ui/lib/language";
import { formatMoney, formatMoneyCompact } from "@workspace/ui/lib/money";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { QuestionCard } from "@/components/question-card";
import { causes } from "@/lib/causes";
import { toSearch } from "@/lib/sales-query";
import {
  ChangeByGroup,
  groupColors,
  ProfitDifference,
  ProfitFlow,
  SellingAndEarning,
} from "./profit-charts";

const splits: Record<SplitBy, string> = {
  category: "Category",
  subcategory: "Subcategory",
  product: "Product",
  country: "Country",
  store: "Store",
};

const parts = Object.keys(causes) as (keyof ProfitParts)[];

/** What a row opens: the same page for that row only, split one level deeper. */
function lookInside(query: ProfitChangeQuery, key: string | null) {
  const deeper: Record<SplitBy, Partial<ProfitChangeQuery> | null> = {
    country: { by: "category" },
    store: { by: "category" },
    category: { by: "subcategory" },
    subcategory: { by: "product" },
    product: null,
  };
  if (key === null || !deeper[query.by]) return undefined;
  return `/profit?${toSearch({ ...query, [query.by]: key, ...deeper[query.by] })}`;
}

/** Keeps the page where it is, so that only the numbers change. */
const InPlaceLink: LinkComponent = (props) => <Link scroll={false} {...props} />;

/** Rows like those of the list beside the donut. The cells carry the colour, to have round ends. */
const listRow =
  "border-0 data-highlighted:bg-transparent data-highlighted:*:bg-muted *:first:rounded-s-md *:last:rounded-e-md";

/** A row lit up from its chart looks like one under the pointer. */
const lit = "data-highlighted:bg-muted/50";

const day = 24 * 60 * 60 * 1000;
const signed = (value: number) => formatSigned(Math.round(value), formatMoney);

export function ProfitReport({
  change,
  overTime,
  query,
}: {
  change: ProfitChange;
  overTime: Overview["overTime"];
  query: ProfitChangeQuery;
}) {
  const router = useRouter();
  const [causeHovered, setCauseHovered] = useState<string | null>(null);
  const [groupsHovered, setGroupsHovered] = useState<(string | null)[]>([]);
  const { current, previous, groups } = change;
  const split = tl(splits[query.by]).toLowerCase();
  const now = formatDateRange({ start: new Date(change.from), end: new Date(change.to) });
  const before = formatDateRange({
    start: new Date(change.previousFrom),
    end: new Date(Date.parse(change.from) - day),
  });
  const rows = groups.map((group) => ({
    ...group,
    change: group.current - group.previous,
    href: lookInside(query, group.key),
  }));

  const colors = groupColors(rows, current.profit - previous.profit);

  // Nothing new and nothing dropped is the usual case, and would only be two empty columns.
  const moved = parts.filter((part) => rows.some((row) => row.parts[part] !== 0));

  return (
    <LinkProvider component={InPlaceLink}>
      <div className="flex flex-col gap-4">
        <QuestionCard
          title={t("What changed your profit")}
          question={t("{now}, compared with {before}.", { now, before })}
        >
          <div className="grid gap-4 @3xl:grid-cols-5 @3xl:gap-8">
            <div className="flex min-w-0 flex-col gap-4 @3xl:col-span-3">
              <div className="flex flex-wrap items-baseline gap-x-3">
                <KPIValue className="text-5xl" value={current.profit} format={formatMoneyCompact} />
                <KPIChange
                  value={current.profit}
                  previous={previous.profit}
                  comparison={t("the period before")}
                />
              </div>
              <ProfitFlow change={change} hovered={causeHovered} onHoverChange={setCauseHovered} />
            </div>
            <div className="min-w-0 @3xl:col-span-2">
              <DataTable
                caption={t("What changed gross profit")}
                className="md:[--data-table-cell-py:0.375rem]"
                density="compact"
              >
                <DataTableHeader>
                  <DataTableRow>
                    <DataTableHead>{t("Cause")}</DataTableHead>
                    <DataTableHead align="end">{t("Change")}</DataTableHead>
                    <DataTableHead>{t("What it means")}</DataTableHead>
                  </DataTableRow>
                </DataTableHeader>
                <DataTableBody>
                  {parts.map((part) => (
                    <DataTableRow
                      key={part}
                      className={lit}
                      highlighted={tl(causes[part].label) === causeHovered}
                      onMouseEnter={() => setCauseHovered(tl(causes[part].label))}
                      onMouseLeave={() => setCauseHovered(null)}
                    >
                      <DataTableRowHead className="whitespace-nowrap" primary>
                        {tl(causes[part].label)}
                      </DataTableRowHead>
                      <DataTableCell align="end">
                        {Math.round(change.parts[part]) === 0 ? "—" : signed(change.parts[part])}
                      </DataTableCell>
                      <DataTableCell className="w-full whitespace-normal text-muted-foreground">
                        {tl(causes[part].meaning)}
                      </DataTableCell>
                    </DataTableRow>
                  ))}
                </DataTableBody>
              </DataTable>
            </div>
          </div>
        </QuestionCard>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-[5fr_3fr]">
          <SellingAndEarning current={current} previous={previous} />
          <ProfitDifference overTime={overTime} />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <h2 className="font-semibold tracking-tight">{t("Look closer")}</h2>
            <p className="text-muted-foreground text-sm">
              {t(
                "The split decides what counts as mix, new and dropped. The total stays the same.",
              )}
            </p>
          </div>
          <ScrollArea className="max-w-full">
            <ToggleGroup
              aria-label={t("Split by")}
              variant="outline"
              size="sm"
              spacing={0}
              value={[query.by]}
              onValueChange={([by]) => {
                if (by) {
                  router.push(`/profit?${toSearch({ ...query, by: by as SplitBy })}`, {
                    scroll: false,
                  });
                }
              }}
            >
              {Object.entries(splits).map(([value, label]) => (
                <ToggleGroupItem key={value} value={value}>
                  {tl(label)}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </ScrollArea>
        </div>
        <div className="grid items-start gap-4 xl:grid-cols-3">
          <ChangeByGroup
            groups={rows}
            hovered={groupsHovered}
            onHoverChange={setGroupsHovered}
            split={split}
            total={current.profit - previous.profit}
          />
          <QuestionCard
            className="[--data-table-surface:var(--color-card)] xl:col-span-2"
            title={t("The full picture")}
            question={
              query.by === "product"
                ? t("What each cause did to every product.")
                : t("Choose a name to look inside it.")
            }
          >
            <DataTable
              caption={t("Every cause by {split}", { split })}
              className="[--data-table-cell-py:0.375rem]"
              density="compact"
            >
              <DataTableHeader className="border-0">
                <DataTableRow className="border-0">
                  <DataTableHead sticky>{tl(splits[query.by])}</DataTableHead>
                  {[
                    t("Before"),
                    t("Now"),
                    t("Change"),
                    ...moved.map((part) => tl(causes[part].label)),
                  ].map((label) => (
                    <DataTableHead key={label} align="end">
                      {label}
                    </DataTableHead>
                  ))}
                </DataTableRow>
              </DataTableHeader>
              <DataTableBody>
                {rows.map((row) => (
                  <DataTableRow
                    key={row.key ?? "others"}
                    className={listRow}
                    highlighted={groupsHovered.includes(row.key)}
                    onMouseEnter={() => setGroupsHovered([row.key])}
                    onMouseLeave={() => setGroupsHovered([])}
                  >
                    <DataTableRowHead
                      // Over the fainter colour that a fixed cell has under the pointer.
                      className="group-data-highlighted/data-table-row:bg-muted!"
                      sticky
                    >
                      <span className="flex items-center gap-2">
                        <span
                          aria-hidden
                          className="size-2.5 shrink-0 rounded-full"
                          style={{ background: colors.get(row.key) }}
                        />
                        {row.href ? (
                          <DataTableRowLink className="font-normal" href={row.href}>
                            {row.name}
                          </DataTableRowLink>
                        ) : (
                          row.name
                        )}
                      </span>
                    </DataTableRowHead>
                    <DataTableCell align="end" className="text-muted-foreground">
                      {formatMoney(row.previous)}
                    </DataTableCell>
                    <DataTableCell align="end" className="text-muted-foreground">
                      {formatMoney(row.current)}
                    </DataTableCell>
                    <DataTableCell align="end" className="font-medium">
                      {signed(row.change)}
                    </DataTableCell>
                    {moved.map((part) => (
                      <DataTableCell key={part} align="end" className="text-muted-foreground">
                        {row.parts[part] === 0 ? "—" : signed(row.parts[part])}
                      </DataTableCell>
                    ))}
                  </DataTableRow>
                ))}
              </DataTableBody>
            </DataTable>
          </QuestionCard>
        </div>
      </div>
    </LinkProvider>
  );
}
