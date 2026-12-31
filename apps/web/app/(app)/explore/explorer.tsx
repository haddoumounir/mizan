"use client";

import { Download04Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  type FilterChoices,
  GroupBy,
  Metric,
  type MetricQuery,
  type MetricResult,
  metricLabels,
  type SalesDays,
} from "@workspace/contracts";
import { Button } from "@workspace/ui/components/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@workspace/ui/components/field";
import { Input } from "@workspace/ui/components/input";
import { NativeSelect, NativeSelectOption } from "@workspace/ui/components/native-select";
import { formatDateRange } from "@workspace/ui/lib/dashboardblocks/format";
import { t, tl } from "@workspace/ui/lib/language";
import { cn } from "@workspace/ui/lib/utils";
import { useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { MetricAnswer } from "@/components/metric-answer";
import { downloadCsv } from "@/lib/download";
import { toSearch } from "@/lib/sales-query";
import { metricTitle } from "@/lib/words";

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** The menus write a query, the address keeps it, and the server answers it. */
export function Explorer({
  query,
  result,
  choices,
  days,
  problem,
}: {
  query: MetricQuery;
  result: MetricResult;
  choices: FilterChoices;
  days: NonNullable<SalesDays>;
  /** Why the query in the address could not be used. */
  problem?: string | undefined;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  // What was chosen, before its answer is here, so that a second choice adds to the first.
  const [asked, setAsked] = useOptimistic(query);
  const change = (changes: Record<string, string | undefined>) => {
    const next = { ...asked, ...changes } as MetricQuery;
    // Choices that do not go together are never sent.
    if (next.groupBy === "month" && next.compare === "before") next.compare = "year";
    if (!next.compare && (next.sort === "rose" || next.sort === "fell")) next.sort = "highest";
    startTransition(() => {
      setAsked(next);
      router.push(`/explore?${toSearch(next)}`, { scroll: false });
    });
  };

  const category = choices.categories.find(({ name }) => name === asked.category);
  const names = (list: string[]) => list.map((name) => ({ value: name, label: name }));
  const menus = [
    {
      key: "metric",
      label: t("Number"),
      value: asked.metric,
      options: Metric.options.map((value) => ({ value, label: tl(metricLabels[value]) })),
    },
    {
      key: "groupBy",
      label: t("Split by"),
      empty: t("Nothing"),
      value: asked.groupBy,
      options: GroupBy.options.map((value) => ({ value, label: capital(tl(value)) })),
    },
    {
      key: "compare",
      label: t("Compare with"),
      empty: t("Nothing"),
      value: asked.compare,
      options: [
        ...(asked.groupBy === "month"
          ? []
          : [{ value: "before", label: t("The days just before") }]),
        { value: "year", label: t("The same days a year earlier") },
      ],
    },
    ...(asked.groupBy && asked.groupBy !== "month"
      ? [
          {
            key: "sort",
            label: t("Show first"),
            value: asked.sort,
            options: [
              { value: "highest", label: t("The highest") },
              { value: "lowest", label: t("The lowest") },
              ...(asked.compare
                ? [
                    { value: "rose", label: t("The best change") },
                    { value: "fell", label: t("The worst change") },
                  ]
                : []),
            ],
          },
        ]
      : []),
    {
      key: "country",
      label: t("Country"),
      empty: t("All countries"),
      value: asked.country,
      options: names(choices.countries),
      resets: { store: undefined },
    },
    {
      key: "store",
      label: t("Store"),
      empty: t("All stores"),
      value: asked.store,
      options: choices.stores.map(({ code, name }) => ({ value: code, label: name })),
    },
    {
      key: "category",
      label: t("Category"),
      empty: t("All categories"),
      value: asked.category,
      options: names(choices.categories.map(({ name }) => name)),
      resets: { subcategory: undefined },
    },
    ...(category
      ? [
          {
            key: "subcategory",
            label: t("Subcategory"),
            empty: t("All subcategories"),
            value: asked.subcategory,
            options: names(category.subcategories),
          },
        ]
      : []),
  ];

  function download() {
    const heading = [capital(tl(query.groupBy ?? "all")), tl(metricLabels[query.metric])];
    const line = (name: string, value: number | null, before: number | null) => [
      name,
      value ?? "",
      ...(query.compare ? [before ?? ""] : []),
    ];
    downloadCsv(`${query.metric}${query.groupBy ? `-by-${query.groupBy}` : ""}.csv`, [
      query.compare ? [...heading, t("Before")] : heading,
      ...result.rows.map(({ name, value, before }) => line(name, value, before)),
      line(t("Total"), result.total.value, result.total.before),
    ]);
  }

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[18rem_minmax(0,1fr)]">
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>{t("What do you want to know?")}</h2>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <FieldGroup className="gap-4">
            {menus.map(({ key, label, empty, value, options, resets }) => (
              <Field key={key}>
                <FieldLabel htmlFor={key}>{label}</FieldLabel>
                <NativeSelect
                  id={key}
                  className="w-full"
                  value={value ?? ""}
                  onChange={(event) =>
                    change({ ...resets, [key]: event.target.value || undefined })
                  }
                >
                  {empty && <NativeSelectOption value="">{empty}</NativeSelectOption>}
                  {options.map((option) => (
                    <NativeSelectOption key={option.value} value={option.value}>
                      {option.label}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </Field>
            ))}
            <Field>
              <FieldLabel htmlFor="product">{t("Product")}</FieldLabel>
              <Input
                key={asked.product}
                id="product"
                placeholder={t("Name or code")}
                defaultValue={asked.product}
                maxLength={200}
                onBlur={({ target }) =>
                  target.value.trim() !== (asked.product ?? "") &&
                  change({ product: target.value.trim() || undefined })
                }
                onKeyDown={({ key, currentTarget }) => key === "Enter" && currentTarget.blur()}
              />
            </Field>
            {(["from", "to"] as const).map((end) => (
              <Field key={`${end}${asked[end]}`}>
                <FieldLabel htmlFor={end}>
                  {end === "from" ? t("First day") : t("Last day")}
                </FieldLabel>
                <Input
                  id={end}
                  type="date"
                  min={end === "from" ? days.first : asked.from}
                  max={end === "from" ? asked.to : days.last}
                  defaultValue={asked[end]}
                  // Not while typing: a year is not finished after its first digit.
                  onBlur={({ target }) =>
                    target.value &&
                    target.validity.valid &&
                    target.value !== asked[end] &&
                    change({ [end]: target.value })
                  }
                />
              </Field>
            ))}
          </FieldGroup>
        </CardContent>
      </Card>
      <Card
        aria-busy={pending}
        className={cn("min-w-0 transition-opacity", pending && "opacity-60")}
      >
        <CardHeader>
          <CardTitle>
            <h2>{metricTitle(query)}</h2>
          </CardTitle>
          <CardDescription>
            {formatDateRange(
              { start: new Date(query.from), end: new Date(query.to) },
              { year: true },
            )}
          </CardDescription>
          <CardAction>
            <Button variant="outline" size="sm" onClick={download}>
              <HugeiconsIcon icon={Download04Icon} aria-hidden data-icon="inline-start" />{" "}
              {t("Download")}
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <FieldError>{problem}</FieldError>
          <MetricAnswer query={query} result={result} />
        </CardContent>
      </Card>
    </div>
  );
}
