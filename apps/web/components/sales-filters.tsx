"use client";

import { ArrowDown01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { FilterChoices, OverviewQuery, OverviewRange } from "@workspace/contracts";
import {
  DateRangePicker,
  FilterMenu,
} from "@workspace/ui/components/dashboardblocks/dashboard-header";
import { usePathname, useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { toSearch } from "@/lib/sales-query";

/** Chooses the days and the part of the sales that a page shows, and keeps both in its address. */
export function SalesFilters({
  query: shown,
  choices,
  lastDay,
}: {
  query: OverviewQuery;
  choices: FilterChoices;
  lastDay: string;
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
      label: "Country",
      allLabel: "All countries",
      options: choices.countries,
      value: query.country,
      choose: (country?: string) => change({ country, store: undefined }),
    },
    {
      label: "Store",
      allLabel: "All stores",
      options: stores.map(({ label }) => label),
      value: stores.find(({ code }) => code === query.store)?.label ?? query.store,
      choose: (label?: string) =>
        change({ store: stores.find((store) => store.label === label)?.code }),
    },
    {
      label: "Category",
      allLabel: "All categories",
      options: choices.categories.map(({ name }) => name),
      value: query.category,
      choose: (name?: string) => change({ category: name, subcategory: undefined }),
    },
    ...(category || query.subcategory
      ? [
          {
            label: "Subcategory",
            allLabel: "All subcategories",
            options: category?.subcategories ?? [],
            value: query.subcategory,
            choose: (subcategory?: string) => change({ subcategory }),
          },
        ]
      : []),
  ];

  return (
    <search className="flex flex-wrap items-center gap-2">
      <DateRangePicker
        size="sm"
        presets={["30d", "90d", "12m"] satisfies OverviewRange[]}
        today={new Date(lastDay)}
        value={query.range}
        onValueChange={(range) => change({ range: range as OverviewRange })}
      />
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
