"use client";

import type { ProfitChange, ProfitChangeQuery, ProfitParts, SplitBy } from "@workspace/contracts";
import { Card, CardContent } from "@workspace/ui/components/card";
import { ChartPanelTable } from "@workspace/ui/components/dashboardblocks/chart-panel";
import { Insights3 } from "@workspace/ui/components/dashboardblocks/insights/insights-03";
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
import { getWaterfallSteps, Waterfall } from "@workspace/ui/components/dashboardblocks/waterfall";
import { ToggleGroup, ToggleGroupItem } from "@workspace/ui/components/toggle-group";
import {
  formatCompact,
  formatCount,
  formatDateRange,
  formatSigned,
} from "@workspace/ui/lib/dashboardblocks/format";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toSearch } from "@/lib/sales-query";

const splits: Record<SplitBy, string> = {
  category: "Category",
  subcategory: "Subcategory",
  product: "Product",
  country: "Country",
  store: "Store",
};

const causes: Record<keyof ProfitParts, { label: string; meaning: string }> = {
  price: { label: "Price", meaning: "Customers paid more or less per unit, discounts included." },
  cost: { label: "Unit cost", meaning: "Each unit cost you more or less to buy." },
  volume: { label: "Volume", meaning: "You sold more or fewer units in total." },
  mix: {
    label: "Mix",
    meaning: "Sales moved towards things that earn more, or less, per unit.",
  },
  new: { label: "New", meaning: "Sold now, but not in the days before." },
  dropped: { label: "Dropped", meaning: "Sold in the days before, but not now." },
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

const day = 24 * 60 * 60 * 1000;
const signed = (value: number) => formatSigned(Math.round(value), formatCount);

export function ProfitReport({
  change,
  query,
}: {
  change: ProfitChange;
  query: ProfitChangeQuery;
}) {
  const router = useRouter();
  const { current, previous, groups } = change;
  const split = splits[query.by].toLowerCase();
  const now = formatDateRange({ start: new Date(change.from), end: new Date(change.to) });
  const before = formatDateRange({
    start: new Date(change.previousFrom),
    end: new Date(Date.parse(change.from) - day),
  });
  const steps = getWaterfallSteps(
    { label: "Before", value: previous.profit },
    // Nothing new and nothing dropped is the usual case, and would only be two empty rows.
    parts
      .filter((part) => change.parts[part] !== 0)
      .map((part) => ({ label: causes[part].label, value: change.parts[part] })),
    "Now",
  );
  const rows = groups.map((group) => ({ ...group, href: lookInside(query, group.key) }));
  const largest = rows.slice(0, 8);
  const others = rows.slice(8).reduce((sum, row) => sum + row.current - row.previous, 0);

  return (
    <LinkProvider component={InPlaceLink}>
      <div className="flex flex-col gap-4">
        <Card>
          <CardContent className="@container flex flex-col gap-4">
            <header className="flex flex-col gap-0.5">
              <h2 className="font-semibold tracking-tight">From profit before to profit now</h2>
              <p className="text-muted-foreground text-sm">
                {now}, compared with {before}.
              </p>
            </header>
            <div className="flex flex-col gap-1 border-t pt-4">
              <KPIValue value={current.profit} format={formatCompact} />
              <KPIChange
                value={current.profit}
                previous={previous.profit}
                comparison="the period before"
              />
            </div>
            <Waterfall
              className="h-80"
              animated={false}
              label={`Gross profit, ${now}, compared with ${before}`}
              totalLabel="Gross profit"
              steps={steps}
              formatter={formatCompact}
              tooltipFormatter={formatCount}
            />
            <ChartPanelTable
              caption="What changed gross profit"
              columns={[
                { key: "label", label: "Cause" },
                { key: "change", label: "Change" },
                { key: "total", label: "Gross profit" },
              ]}
              rows={steps.map(({ kind, label, value, to }) => ({
                label,
                change: kind === "total" ? "—" : signed(value),
                total: formatCount(to),
              }))}
            />
            <dl className="grid gap-x-6 gap-y-3 border-t pt-4 text-sm @lg:grid-cols-2 @3xl:grid-cols-3">
              {parts.map((part) => (
                <div key={part}>
                  <dt className="font-medium">{causes[part].label}</dt>
                  <dd className="text-muted-foreground">{causes[part].meaning}</dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <h2 className="font-semibold tracking-tight">Look closer</h2>
            <p className="text-muted-foreground text-sm">
              The split decides what counts as mix, new and dropped. The total stays the same.
            </p>
          </div>
          <ToggleGroup
            aria-label="Split by"
            variant="outline"
            size="sm"
            spacing={0}
            className="max-w-full overflow-x-auto"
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
                {label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
        <Insights3
          title={`What drove the change, by ${split}`}
          description={
            query.by === "product"
              ? "The products that moved profit most."
              : "Choose a name to look inside it."
          }
          metric="Gross profit"
          previous={previous.profit}
          formatter={formatCompact}
          contributions={[
            ...largest.map(({ name, href, ...row }) => ({
              label: name,
              href,
              value: row.current - row.previous,
            })),
            ...(rows.length > 8 ? [{ label: "All others", value: others, rest: true }] : []),
          ]}
        />
        <Card className="[--data-table-surface:var(--color-card)]">
          <CardContent>
            <DataTable caption={`Every cause by ${split}`} density="compact">
              <DataTableHeader>
                <DataTableRow>
                  <DataTableHead sticky>{splits[query.by]}</DataTableHead>
                  {["Before", "Now", "Change", ...parts.map((part) => causes[part].label)].map(
                    (label) => (
                      <DataTableHead key={label} align="end">
                        {label}
                      </DataTableHead>
                    ),
                  )}
                </DataTableRow>
              </DataTableHeader>
              <DataTableBody>
                {rows.map((row) => (
                  <DataTableRow key={row.key ?? "others"}>
                    <DataTableRowHead primary sticky>
                      {row.href ? (
                        <DataTableRowLink href={row.href}>{row.name}</DataTableRowLink>
                      ) : (
                        row.name
                      )}
                    </DataTableRowHead>
                    <DataTableCell align="end">{formatCount(row.previous)}</DataTableCell>
                    <DataTableCell align="end">{formatCount(row.current)}</DataTableCell>
                    <DataTableCell align="end" className="font-medium">
                      {signed(row.current - row.previous)}
                    </DataTableCell>
                    {parts.map((part) => (
                      <DataTableCell key={part} align="end">
                        {row.parts[part] === 0 ? "—" : signed(row.parts[part])}
                      </DataTableCell>
                    ))}
                  </DataTableRow>
                ))}
              </DataTableBody>
            </DataTable>
          </CardContent>
        </Card>
      </div>
    </LinkProvider>
  );
}
