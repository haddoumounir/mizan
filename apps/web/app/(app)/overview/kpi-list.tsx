"use client";

import {
  averageDiscount,
  type Figures,
  margin,
  type Overview,
  returnRate,
} from "@workspace/contracts";
import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/card";
import { AreaSparkline } from "@workspace/ui/components/charts/sparkline";
import { KPIChange, KPIValue } from "@workspace/ui/components/dashboardblocks/kpi";
import { formatCompact, formatDate, formatPercent } from "@workspace/ui/lib/dashboardblocks/format";
import { t, tl } from "@workspace/ui/lib/language";
import { formatMoneyCompact } from "@workspace/ui/lib/money";

type Kpi = {
  title: string;
  /** Why the number is here. */
  question: string;
  read: (figures: Figures) => number | null;
  isShare?: boolean;
  isMoney?: boolean;
  goodDirection?: "down";
};

const kpis: Kpi[] = [
  {
    title: "Revenue",
    question: "Do customers spend more?",
    read: ({ revenue }) => revenue,
    isMoney: true,
  },
  { title: "Margin", question: "How much of each sale do you keep?", read: margin, isShare: true },
  { title: "Units sold", question: "Do you really sell more goods?", read: ({ units }) => units },
  {
    title: "Average discount",
    question: "How much do you give away?",
    read: averageDiscount,
    isShare: true,
    goodDirection: "down",
  },
  {
    title: "Returned goods",
    question: "Do customers keep what they buy?",
    read: returnRate,
    isShare: true,
    goodDirection: "down",
  },
];

/** The numbers around gross profit: small, because they explain it. */
export function KpiList({ current, previous, overTime }: Overview) {
  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>
          <h2>{t("Behind the profit")}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1">
        <ul className="flex h-full flex-col justify-between divide-y">
          {kpis.map(({ title: name, question, read, isShare, isMoney, goodDirection }) => {
            const title = tl(name);
            const shown = (figures: Figures | null) => {
              const value = figures && read(figures);
              return value === null ? undefined : value * (isShare ? 100 : 1);
            };
            const format = isShare
              ? (value: number) => formatPercent(value / 100)
              : isMoney
                ? formatMoneyCompact
                : formatCompact;
            return (
              <li
                key={title}
                className="flex flex-1 items-center gap-3 py-3 md:py-2 first:pt-0 last:pb-0"
              >
                <div className="flex min-w-0 flex-1 flex-col">
                  <h3 className="font-medium">{title}</h3>
                  <p className="text-xs text-muted-foreground">{tl(question)}</p>
                </div>
                <div className="w-16 shrink-0 2xl:w-28">
                  <AreaSparkline
                    accessibility={{ label: t("{title} over time", { title }), rowKey: "from" }}
                    data={overTime.map((point) => ({
                      from: formatDate(point.from, "day"),
                      value: shown(point.current) ?? 0,
                    }))}
                    dataKey="value"
                    endDot
                    height={32}
                  />
                </div>
                <div className="flex w-18 shrink-0 flex-col items-end">
                  <KPIValue
                    className="text-lg font-medium"
                    format={format}
                    value={shown(current)}
                  />
                  <KPIChange
                    changeType={isShare ? "points" : "percent"}
                    className="text-xs"
                    comparison={t("the period before")}
                    goodDirection={goodDirection}
                    previous={shown(previous)}
                    value={shown(current)}
                    variant="short"
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
