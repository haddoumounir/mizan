"use client";

import { ArrowDown01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type {
  FilterChoices,
  SalesFilters as Filters,
  OverviewQuery,
  OverviewRange,
} from "@workspace/contracts";
import {
  DateRangePicker,
  FilterMenu,
} from "@workspace/ui/components/dashboardblocks/dashboard-header";
import { t } from "@workspace/ui/lib/language";
import { usePathname, useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { toSearch } from "@/lib/sales-query";

/** Chooses the days and the part of the sales that a page shows, and keeps both in its address. */
export function SalesFilters({
  query: shown,
  choices,
  lastDay,
}: {
  /** Without a range, the days cannot be chosen. */
  query: Filters & Partial<Pick<OverviewQuery, "range" | "product">>;
  choices: FilterChoices;
  lastDay?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [, startTransition] = useTransition();
  // What was chosen, before the page shows it, so that a second choice adds to the first.
  const [query, setQuery] = useOptimistic(shown);
  const change = (changes: Partial<OverviewQuery>) =>
    startTransition(() => {
      const next = { ...query, ...changes };
      setQuery(next);
      router.push(`${pathname}?${toSearch(next)}`, { scroll: false });
    });

  const stores = choices.stores.map(({ code, name }) => ({
    code,
    label: name === code ? code : `${name} (${code})`,
  }));
  const category = choices.categories.find(({ name }) => name === query.category);
  const menus = [
    {
      label: t("Country"),
      allLabel: t("All countries"),
      options: choices.countries,
      value: query.country,
      choose: (country?: string) => change({ country, store: undefined }),
    },
    {
      label: t("Store"),
      allLabel: t("All stores"),
      options: stores.map(({ label }) => label),
      value: stores.find(({ code }) => code === query.store)?.label ?? query.store,
      choose: (label?: string) =>
        change({ store: stores.find((store) => store.label === label)?.code }),
    },
    {
      label: t("Category"),
      allLabel: t("All categories"),
      options: choices.categories.map(({ name }) => name),
      value: query.category,
      choose: (name?: string) => change({ category: name, subcategory: undefined }),
    },
    ...(category || query.subcategory
      ? [
          {
            label: t("Subcategory"),
            allLabel: t("All subcategories"),
            options: category?.subcategories ?? [],
            value: query.subcategory,
            choose: (subcategory?: string) => change({ subcategory }),
          },
        ]
      : []),
    // Too many to choose from here: it comes with a link, and can be cleared.
    ...(query.product
      ? [
          {
            label: t("Product"),
            allLabel: t("All products"),
            options: [query.product],
            value: query.product,
            choose: (product?: string) => change({ product }),
          },
        ]
      : []),
  ];

  return (
    <search className="flex flex-wrap items-center gap-2">
      {query.range && lastDay && (
        <DateRangePicker
          size="sm"
          presets={["30d", "90d", "12m"] satisfies OverviewRange[]}
          today={new Date(lastDay)}
          value={query.range}
          onValueChange={(range) => change({ range: range as OverviewRange })}
        />
      )}
      {menus.map(({ choose, value, ...menu }) => (
        <FilterMenu
          key={menu.label}
          {...menu}
          value={value ?? null}
          onValueChange={(next) => choose(next ?? undefined)}
        >
          {value ? `${menu.label}: ${value}` : menu.allLabel}
          <HugeiconsIcon icon={ArrowDown01Icon} aria-hidden data-icon="inline-end" />
        </FilterMenu>
      ))}
    </search>
  );
}
