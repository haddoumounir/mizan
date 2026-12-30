"use client";

import type { Overview, ProfitChange, ProfitParts } from "@workspace/contracts";
import { buttonVariants } from "@workspace/ui/components/button";
import { Bar } from "@workspace/ui/components/charts/bar";
import { BarChart } from "@workspace/ui/components/charts/bar-chart";
import { BarXAxis } from "@workspace/ui/components/charts/bar-x-axis";
import { BarYAxis } from "@workspace/ui/components/charts/bar-y-axis";
import { Grid } from "@workspace/ui/components/charts/grid";
import { ChartTooltip } from "@workspace/ui/components/charts/tooltip";
import { waterfallData } from "@workspace/ui/components/charts/waterfall";
import { formatCompact, formatCount, formatSigned } from "@workspace/ui/lib/dashboardblocks/format";
import Link from "next/link";
import { NothingBefore, QuestionCard } from "@/components/question-card";
import { causes } from "@/lib/causes";
import { withOwnNames } from "./own-names";

const colors = {
  increase: "var(--chart-positive)",
  decrease: "var(--chart-negative)",
  total: "var(--chart-foreground-muted)",
};

export function ProfitCauses({
  change,
  previous,
  href,
}: Pick<Overview, "previous"> & { change: ProfitChange | null; href: string }) {
  const parts = Object.entries(change?.parts ?? {}) as [keyof ProfitParts, number][];
  return (
    <QuestionCard
      title="What changed profit"
      question="Is it prices, costs or volume?"
      action={
        <Link href={href} className={buttonVariants({ variant: "outline", size: "sm" })}>
          See the causes
        </Link>
      }
    >
      {change && previous ? (
        <BarChart
          accessibility={{
            label: "What changed profit",
            formatValue: formatCount,
            table: "toggle",
          }}
          data={waterfallData(
            [
              { label: "Before", value: change.previous.profit, total: true },
              ...parts
                .filter(([, value]) => Math.round(value) !== 0)
                .map(([part, value]) => ({ label: causes[part].label, value, total: false })),
              { label: "Now", value: change.current.profit, total: true },
            ],
            { colors },
          )}
          aspectRatio="auto"
          barGap={0.45}
          className="h-80 md:h-chart"
          margin={{ top: 8, right: 16, bottom: 28, left: 76 }}
          orientation="horizontal"
          xDataKey="label"
        >
          <Grid horizontal={false} vertical />
          <Bar
            baseKey="waterfallStart"
            colorKey="waterfallColor"
            dataKey="waterfallEnd"
            lineCap={4}
          />
          <BarYAxis />
          <BarXAxis formatValue={formatCompact} />
          <ChartTooltip
            dotColor={(row) => String(row.waterfallColor)}
            rows={(row) => [
              row.waterfallKind === "total"
                ? {
                    color: colors.total,
                    label: "Gross profit",
                    value: formatCount(Number(row.waterfallEnd)),
                  }
                : {
                    color: String(row.waterfallColor),
                    label: "Change",
                    value: formatSigned(Number(row.value), formatCount),
                  },
            ]}
          />
        </BarChart>
      ) : (
        <NothingBefore />
      )}
    </QuestionCard>
  );
}

export function ProductMovers({ movers, previous }: Overview) {
  return (
    <QuestionCard
      title="Products that moved profit"
      question="Which ones should you look at first?"
    >
      {previous && movers.length > 0 ? (
        <BarChart
          accessibility={{
            label: "Change in gross profit by product",
            names: { change: "Change" },
            formatValue: (value) => formatSigned(value, formatCount),
            rowLabel: "Product",
            table: "toggle",
          }}
          data={withOwnNames(movers).map(({ name, current, previous }) => ({
            name,
            current,
            previous,
            change: current - previous,
            color: current < previous ? colors.decrease : colors.increase,
          }))}
          aspectRatio="auto"
          className="h-80 md:h-chart"
          barGap={0.45}
          margin={{ top: 8, right: 16, bottom: 28, left: 124 }}
          orientation="horizontal"
          xDataKey="name"
        >
          <Grid horizontal={false} vertical />
          <Bar colorKey="color" dataKey="change" lineCap={4} />
          <BarYAxis />
          <BarXAxis formatValue={(value) => formatSigned(value, formatCompact)} />
          <ChartTooltip
            rows={(row) => [
              { color: colors.total, label: "Before", value: formatCount(Number(row.previous)) },
              { color: colors.total, label: "Now", value: formatCount(Number(row.current)) },
              {
                color: String(row.color),
                label: "Change",
                value: formatSigned(Number(row.change), formatCount),
              },
            ]}
          />
        </BarChart>
      ) : (
        <NothingBefore />
      )}
    </QuestionCard>
  );
}
