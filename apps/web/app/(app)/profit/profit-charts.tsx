"use client";

import type { Overview, ProfitChange, ProfitParts } from "@workspace/contracts";
import { Grid } from "@workspace/ui/components/charts/grid";
import { Line, LineChart } from "@workspace/ui/components/charts/line-chart";
import { PieCenter } from "@workspace/ui/components/charts/pie-center";
import { PieChart } from "@workspace/ui/components/charts/pie-chart";
import { PieSlice } from "@workspace/ui/components/charts/pie-slice";
import { ProfitLossLine } from "@workspace/ui/components/charts/profit-loss-line";
import { RadarArea } from "@workspace/ui/components/charts/radar-area";
import { RadarAxis } from "@workspace/ui/components/charts/radar-axis";
import { RadarChart } from "@workspace/ui/components/charts/radar-chart";
import { useRadarStable } from "@workspace/ui/components/charts/radar-context";
import { RadarGrid } from "@workspace/ui/components/charts/radar-grid";
import { RadarLabels } from "@workspace/ui/components/charts/radar-labels";
import {
  SankeyChart,
  SankeyLink,
  SankeyNode,
  SankeyTooltip,
} from "@workspace/ui/components/charts/sankey";
import { ChartTooltip } from "@workspace/ui/components/charts/tooltip";
import { TooltipContent } from "@workspace/ui/components/charts/tooltip/tooltip-content";
import { XAxis } from "@workspace/ui/components/charts/x-axis";
import { YAxis } from "@workspace/ui/components/charts/y-axis";
import { formatPercent, formatSigned } from "@workspace/ui/lib/dashboardblocks/format";
import { t, tl } from "@workspace/ui/lib/language";
import { formatMoney, formatMoneyCompact } from "@workspace/ui/lib/money";
import { useMemo, useState } from "react";
import { ChartLegend } from "@/components/chart-legend";
import { ChartList } from "@/components/chart-list";
import { QuestionCard } from "@/components/question-card";
import { causes } from "@/lib/causes";
import { compareWithBefore } from "@/lib/compare";
import { profitFlow } from "@/lib/profit-flow";

const up = "var(--chart-positive)";
const down = "var(--chart-negative)";
const neutral = "var(--chart-foreground-muted)";
const signedCompact = (value: number) => formatSigned(value, formatMoneyCompact);
const signedCount = (value: number) => formatSigned(Math.round(value), formatMoney);

/** Where the earlier profit went, and what was added to it. */
export function ProfitFlow({
  change,
  hovered,
  onHoverChange,
}: {
  change: Pick<ProfitChange, "previous" | "current" | "parts">;
  /** The name of the cause to light up. */
  hovered: string | null;
  onHoverChange: (name: string | null) => void;
}) {
  const flow = useMemo(() => profitFlow(change), [change]);
  if (!flow) {
    return (
      <p className="text-sm text-muted-foreground">
        {t(
          "There is no profit to follow from one period to the other, so only the numbers are shown.",
        )}
      </p>
    );
  }
  const nodeOf = (name: string | null) => {
    const index = flow.nodes.findIndex((node) => node.name === name);
    return index === -1 ? null : index;
  };
  const changeOf = new Map(
    (Object.keys(causes) as (keyof ProfitParts)[]).map((part) => [
      tl(causes[part].label),
      change.parts[part],
    ]),
  );
  const color = ({ name }: { name: string }) => {
    const value = changeOf.get(name);
    if (value === undefined) return neutral;
    return value < 0 ? down : up;
  };
  return (
    <SankeyChart
      accessibility={{
        label: t("From profit before to profit now"),
        valueLabel: t("Gross profit"),
        formatValue: formatMoney,
      }}
      aspectRatio="auto"
      className="h-80 md:h-60 xl:h-auto xl:min-h-60 xl:flex-1"
      data={flow}
      hoveredNodeIndex={nodeOf(hovered)}
      onNodeHoverChange={(index) =>
        onHoverChange(index === null ? null : (flow.nodes[index]?.name ?? null))
      }
      // The first flow is what stayed. After it, each cause has one, in the order of the nodes.
      onLinkHoverChange={(index) =>
        onHoverChange(index ? (flow.nodes[index + 1]?.name ?? null) : null)
      }
      margin={{ top: 16, right: 84, bottom: 24, left: 72 }}
      nodePadding={40}
    >
      <SankeyLink getNodeColor={color} strokeOpacity={0.35} />
      <SankeyNode
        formatValue={(value, { name }) => {
          const part = changeOf.get(name);
          return part === undefined ? formatMoneyCompact(value) : signedCompact(part);
        }}
        getNodeColor={color}
      />
      <SankeyTooltip
        formatValue={formatMoney}
        nodeContent={({ node }) => {
          const part = changeOf.get(node.name);
          return (
            <TooltipContent
              title={node.name}
              rows={[
                {
                  color: color(node),
                  label: part === undefined ? t("Gross profit") : t("Change"),
                  value: part === undefined ? formatMoney(node.value ?? 0) : signedCount(part),
                },
              ]}
            />
          );
        }}
      />
    </SankeyChart>
  );
}

const beforeColor = neutral;
const nowColor = "var(--chart-line-primary)";

/** Marks the corner of one measure. */
function RadarCorner({ index }: { index: number }) {
  const { getPointPosition, data, metrics } = useRadarStable();
  const edge = getPointPosition(index, 100);
  const key = metrics[index]?.key ?? "";
  return (
    <g pointerEvents="none">
      <line x2={edge.x} y2={edge.y} stroke="var(--foreground)" strokeWidth={1.5} />
      {data.map(({ label, color, values }) => {
        const { x, y } = getPointPosition(index, values[key] ?? 0);
        return (
          <circle
            key={label}
            cx={x}
            cy={y}
            r={6}
            fill={color}
            stroke="var(--card)"
            strokeWidth={2}
          />
        );
      })}
    </g>
  );
}

/** Every measure is 100 before, so that they fit on one scale. */
export function SellingAndEarningChart(totals: Pick<ProfitChange, "current" | "previous">) {
  const measures = compareWithBefore(totals);
  const [hovered, setHovered] = useState<number | null>(null);
  const edge = Math.max(100, ...measures.map(({ index }) => index));
  const values = (of: (measure: (typeof measures)[number]) => number) =>
    Object.fromEntries(
      measures.map((measure) => [measure.key, (Math.max(0, of(measure)) / edge) * 100]),
    );
  return (
    <>
      <ChartLegend
        items={[
          { label: t("Now"), color: nowColor },
          { label: t("Before"), color: beforeColor },
        ]}
      />
      <div className="flex flex-col gap-4 @lg:flex-row @lg:items-center">
        {/* The list beside it says the same, and more. */}
        <div
          aria-hidden
          className="mx-auto aspect-square w-full max-w-72 -my-3 @lg:mx-6 shrink-0 md:max-w-60"
          data-slot="radar"
          // The nearest corner, by the direction from the middle. The first one points up.
          onMouseMove={({ currentTarget, clientX, clientY }) => {
            const { left, top, width, height } = currentTarget.getBoundingClientRect();
            const angle = Math.atan2(clientY - top - height / 2, clientX - left - width / 2);
            const turn = angle / (2 * Math.PI) + 0.25;
            setHovered((Math.round(turn * measures.length) + measures.length) % measures.length);
          }}
          onMouseLeave={() => setHovered(null)}
        >
          <RadarChart
            accessibility={false}
            data={[
              { label: t("Before"), color: beforeColor, values: values(() => 100) },
              { label: t("Now"), color: nowColor, values: values(({ index }) => index) },
            ]}
            levels={4}
            margin={50}
            metrics={measures}
          >
            <RadarGrid showLabels={false} />
            <RadarAxis />
            <RadarLabels offset={34} />
            <RadarArea index={0} showPoints={false} />
            <RadarArea index={1} />
            {hovered !== null && <RadarCorner index={hovered} />}
          </RadarChart>
        </div>
        <div className="min-w-0 flex-1">
          <ChartList
            label={t("Each measure, and what it was before")}
            items={measures.map(({ label, before, now, index, format }, at) => ({
              name: label,
              value: formatSigned(index / 100 - 1, (value) =>
                formatPercent(value, { maximumFractionDigits: 1 }),
              ),
              detail: <span className="text-xs">{`${format(before)} → ${format(now)}`}</span>,
              isHovered: hovered === at,
            }))}
            onHoverChange={setHovered}
          />
        </div>
      </div>
    </>
  );
}

export function SellingAndEarning(totals: Pick<ProfitChange, "current" | "previous">) {
  // Fewer corners are not a shape.
  if (compareWithBefore(totals).length < 3) return null;
  return (
    <QuestionCard
      title={
        totals.current.profit < totals.previous.profit
          ? t("Selling less, or earning less?")
          : t("Selling more, or earning more?")
      }
      question={t("How much you sell, and what you earn on each unit.")}
    >
      <SellingAndEarningChart {...totals} />
    </QuestionCard>
  );
}

/** When the change happened: above zero is a better stretch than the one it is compared with. */
export function ProfitDifference({ overTime }: Pick<Overview, "overTime">) {
  const color = (value: unknown) => (Number(value) < 0 ? down : up);
  return (
    <QuestionCard
      title={t("When it happened")}
      question={t("Gross profit above or below the same days of the period before.")}
    >
      <LineChart
        accessibility={{
          label: t("Difference in gross profit over time"),
          names: { difference: t("Difference") },
          formatValue: signedCount,
          table: "toggle",
        }}
        aspectRatio="auto"
        className="h-56 md:h-auto md:min-h-chart md:flex-1"
        data={overTime.map((point) => ({
          // The same day for every reader, whatever their time zone.
          date: new Date(`${point.from}T00:00`),
          difference: point.current.profit - point.previous.profit,
        }))}
        margin={{ top: 12, right: 16, bottom: 36, left: 52 }}
      >
        <Grid
          highlightRowStroke="var(--foreground)"
          highlightRowStrokeOpacity={0.35}
          highlightRowValues={[0]}
          horizontal
        />
        {/* Not drawn: it tells the axis and the tooltip about the line below. */}
        <Line
          dataKey="difference"
          fadeEdges={false}
          showHighlight={false}
          stroke="transparent"
          strokeWidth={0}
        />
        <ProfitLossLine dataKey="difference" strokeWidth={2} />
        <XAxis />
        <YAxis formatValue={signedCompact} />
        <ChartTooltip
          indicatorColor={(point) => color(point.difference)}
          rows={(point) => [
            {
              color: color(point.difference),
              label: t("Difference"),
              value: signedCount(Number(point.difference)),
            },
          ]}
        />
      </LineChart>
    </QuestionCard>
  );
}

const mostSlices = 5;

type Group = Pick<ProfitChange["groups"][number], "key" | "name"> & {
  change: number;
  href?: string | undefined;
};

const sum = (groups: Group[]) => groups.reduce((all, { change }) => all + change, 0);

/** The groups that moved the way the total did, largest first, and the slices they are drawn as. */
function sliceGroups(groups: Group[], total: number) {
  const fell = total < 0;
  const moved = groups
    .filter(({ change }) => Math.round(change) !== 0 && change < 0 === fell)
    .sort((a, b) => Math.abs(b.change) - Math.abs(a.change));
  const rest = moved.slice(mostSlices);
  const slices = [
    ...moved.slice(0, mostSlices).map((group) => ({ ...group, keys: [group.key] })),
    ...(rest.length > 0
      ? [
          {
            name: t("{count} others", { count: rest.length }),
            change: sum(rest),
            href: undefined,
            keys: rest.map(({ key }) => key),
          },
        ]
      : []),
  ].map((row, index) => ({
    ...row,
    // One colour, lighter for each smaller slice: the order is what it shows.
    color: `color-mix(in oklab, ${fell ? down : up} ${100 - index * 14}%, var(--card))`,
  }));
  return { moved, slices };
}

/** The colour of each group: its slice, or that of a change the other way. */
export function groupColors(groups: Group[], total: number) {
  const { slices } = sliceGroups(groups, total);
  return new Map(
    groups.map(({ key, change }) => [
      key,
      slices.find(({ keys }) => keys.includes(key))?.color ??
        (Math.round(change) === 0 ? neutral : change < 0 ? down : up),
    ]),
  );
}

/** Which groups the change comes from. Only the ones that moved the way the total did. */
export function ChangeByGroup({
  split,
  total,
  groups,
  hovered,
  onHoverChange,
}: {
  split: string;
  /** How much profit changed in all. */
  total: number;
  groups: Group[];
  /** The keys of the groups to light up. */
  hovered: Group["key"][];
  onHoverChange: (keys: Group["key"][]) => void;
}) {
  const fell = total < 0;
  const { moved, slices } = sliceGroups(groups, total);
  const lit = slices.findIndex(({ keys }) => keys.some((key) => hovered.includes(key)));
  const light = (index: number | null) =>
    onHoverChange(index === null ? [] : (slices[index]?.keys ?? []));
  const whole = sum(moved);
  const against = sum(groups) - whole;
  return (
    <QuestionCard
      title={fell ? t("Where profit was lost") : t("Where profit was gained")}
      question={t(fell ? "Which {split} lost the most?" : "Which {split} gained the most?", {
        split: tl(split),
      })}
    >
      {slices.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("Nothing changed here.")}</p>
      ) : (
        <>
          {/* The list below says the same, and more. */}
          <div className="flex flex-col gap-4 @lg:flex-row @lg:items-center @lg:gap-8">
            <div aria-hidden className="mx-auto size-52 shrink-0 md:size-48">
              <PieChart
                accessibility={false}
                cornerRadius={3}
                data={slices.map(({ name, change, color }) => ({
                  label: name,
                  value: Math.abs(change),
                  color,
                }))}
                hoverOffset={6}
                hoveredIndex={lit === -1 ? null : lit}
                innerRadius={66}
                onHoverChange={light}
                padAngle={0.03}
              >
                {slices.map(({ name }, index) => (
                  <PieSlice key={name} index={index} />
                ))}
                <PieCenter>
                  {({ value, label, isHovered }) => (
                    <div className="flex flex-col items-center text-center">
                      <span className="text-2xl font-medium tabular-nums">
                        {signedCompact(fell ? -value : value)}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {isHovered ? label : fell ? t("lost") : t("gained")}
                      </span>
                    </div>
                  )}
                </PieCenter>
              </PieChart>
            </div>
            <div className="min-w-0 flex-1">
              <ChartList
                label={t("Change by {split}", { split: tl(split) })}
                items={slices.map(({ name, change, color, href }, index) => ({
                  name,
                  color,
                  href,
                  value: signedCompact(change),
                  detail: formatPercent(change / whole, { maximumFractionDigits: 0 }),
                  isHovered: lit === index,
                }))}
                onHoverChange={light}
              />
            </div>
          </div>
          {Math.round(against) !== 0 && (
            <p className="text-xs text-muted-foreground">
              {t(
                fell
                  ? "Not in this chart: the others gained {amount}."
                  : "Not in this chart: the others lost {amount}.",
                { amount: formatMoneyCompact(Math.abs(against)) },
              )}
            </p>
          )}
        </>
      )}
    </QuestionCard>
  );
}
