"use client";

import { describeRun, numbersIn, type QueryRun, splitAtNumbers } from "@workspace/contracts";
import { Button, buttonVariants } from "@workspace/ui/components/button";
import { ScrollArea } from "@workspace/ui/components/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@workspace/ui/components/sheet";
import { formatDateRange, formatSigned } from "@workspace/ui/lib/dashboardblocks/format";
import { t, tl } from "@workspace/ui/lib/language";
import { formatMoney } from "@workspace/ui/lib/money";
import Link from "next/link";
import { useState } from "react";
import { ChartList } from "@/components/chart-list";
import { MetricAnswer } from "@/components/metric-answer";
import { causes } from "@/lib/causes";
import { toSearch } from "@/lib/sales-query";
import { metricTitle } from "@/lib/words";

const titleOf = (source: QueryRun) =>
  source.kind === "metric" ? metricTitle(source.query) : t("What changed gross profit");
const periodOf = (source: QueryRun) => {
  const { from, to } = source.kind === "metric" ? source.query : source.result;
  return formatDateRange({ start: new Date(from), end: new Date(to) }, { year: true });
};
const hrefOf = ({ kind, query }: QueryRun) =>
  `/${kind === "metric" ? "explore" : "profit"}?${toSearch(query)}`;

/** An answer in which each number opens the query it came from. */
export function AnswerText({
  text,
  sources,
  onOpen,
}: {
  text: string;
  sources: QueryRun[];
  onOpen: (source: QueryRun) => void;
}) {
  const known = sources.map((source) => ({
    source,
    numbers: new Set(numbersIn(describeRun(source))),
  }));
  return (
    <p className="max-w-prose text-base leading-relaxed whitespace-pre-line">
      {splitAtNumbers(text).map(({ text, number }, index) => {
        const from = known.find(({ numbers }) => number && numbers.has(number))?.source;
        return from ? (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: the parts of a finished text never move
            key={index}
            type="button"
            aria-label={t("{text}, open its source", { text })}
            className="rounded-sm font-medium underline decoration-muted-foreground/50 decoration-dotted underline-offset-4 outline-none hover:decoration-solid focus-visible:ring-3 focus-visible:ring-ring/30"
            onClick={() => onOpen(from)}
          >
            {text}
          </button>
        ) : (
          text
        );
      })}
    </p>
  );
}

export const SourceButton = ({
  source,
  onOpen,
}: {
  source: QueryRun;
  onOpen: (source: QueryRun) => void;
}) => (
  <Button variant="outline" size="sm" onClick={() => onOpen(source)}>
    {titleOf(source)}
  </Button>
);

/** The query behind an answer, with the numbers it gave at that moment. */
export function SourceSheet({
  source,
  onClose,
}: {
  source: QueryRun | undefined;
  onClose: () => void;
}) {
  return (
    <Sheet open={source !== undefined} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="data-[side=right]:w-full data-[side=right]:sm:max-w-xl">
        {source && (
          <>
            <SheetHeader>
              <SheetTitle>{titleOf(source)}</SheetTitle>
              <SheetDescription>
                {t("{source}, as it was when you asked.", { source: periodOf(source) })}
              </SheetDescription>
            </SheetHeader>
            <ScrollArea fitWidth className="min-h-0 flex-1">
              <div className="px-6">
                {source.kind === "metric" ? (
                  <MetricAnswer query={source.query} result={source.result} />
                ) : (
                  <ChangeAnswer result={source.result} by={source.query.by} />
                )}
              </div>
            </ScrollArea>
            <SheetFooter>
              <Link href={hrefOf(source)} className={buttonVariants({ variant: "outline" })}>
                {t("Open with today's sales")}
              </Link>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

const moved = (value: number) => formatSigned(Math.round(value), formatMoney);

function ChangeAnswer({
  result: { current, previous, parts, groups },
  by,
}: Pick<Extract<QueryRun, { kind: "change" }>, "result"> & { by: string }) {
  const [hovered, setHovered] = useState<string | null>(null);
  const lists = [
    {
      label: t("Gross profit"),
      items: [
        { name: t("Before"), value: formatMoney(previous.profit) },
        { name: t("Now"), value: formatMoney(current.profit) },
        { name: t("Change"), value: moved(current.profit - previous.profit) },
      ],
    },
    {
      label: t("Causes"),
      items: (Object.keys(causes) as (keyof typeof causes)[]).map((part) => ({
        name: tl(causes[part].label),
        value: moved(parts[part]),
      })),
    },
    {
      label: t("By {by}", { by }),
      items: groups.map(({ name, change }) => ({ name, value: moved(change) })),
    },
  ];
  return (
    <div className="flex flex-col gap-6">
      {lists.map(({ label, items }) => (
        <section key={label} className="flex flex-col gap-2">
          <h3 className="px-2 font-medium">{label}</h3>
          <ChartList
            label={label}
            items={items.map((item) => ({ ...item, isHovered: hovered === label + item.name }))}
            onHoverChange={(index) =>
              setHovered(index === null ? null : label + (items[index]?.name ?? ""))
            }
          />
        </section>
      ))}
    </div>
  );
}
