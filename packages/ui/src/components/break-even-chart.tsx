"use client"

import { t } from "@workspace/ui/lib/language";
import {  } from "@workspace/ui/lib/language"
import {
  ChartTooltipFrame,
  ChartTooltipItem,
  chartAlignedTicks,
  chartAxisProps,
  chartGridProps,
  chartLineCursor,
  chartReferenceLabel,
  chartReferenceProps,
  chartValueAxisWidth,
} from "@workspace/ui/components/dashboardblocks/chart"
import {
  ChartPanelFigure,
  ChartPanelLegend,
} from "@workspace/ui/components/dashboardblocks/chart-panel"
import {
  formatPercent,
  formatSigned,
} from "@workspace/ui/lib/dashboardblocks/format"
import { formatMoney, formatMoneyCompact } from "@workspace/ui/lib/money"
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

type Amounts = { units: number; profit: number }

const breakEvenColor = "var(--color-foreground)"
const percent = (value: number) =>
  formatSigned(value, (ratio) => formatPercent(ratio, { maximumFractionDigits: 1 }))
const gain = (value: number) => formatSigned(Math.round(value), formatMoney)

/** The change in profit for every change in units, with the break-even point and each case on it. */
export function BreakEvenChart({
  current,
  breakEven,
  cases,
  saved = 0,
  hovered = null,
  onHoverChange,
}: {
  current: Amounts
  /** The change in units that leaves profit where it is, as a ratio. Null when there is none. */
  breakEven: number | null
  cases: (Amounts & { label: string; color: string })[]
  /** Costs that go away whatever is sold. They are part of the profit of each case. */
  saved?: number
  /** The label of the case to light up. */
  hovered?: string | null
  onHoverChange?: (label: string | null) => void
}) {
  const [first] = cases
  if (!first) return null
  const profitPerUnit = (first.profit - saved) / first.units
  const dots = cases.map(({ label, color, units, profit }) => ({
    label,
    color,
    change: units / current.units - 1,
    profit: profit - current.profit,
  }))

  // Wide enough for every point, unless breaking even would take twice the units or more.
  const shown = breakEven !== null && Math.abs(breakEven) < 1 ? breakEven : null
  const changes = [-0.02, 0.02, shown ?? 0, ...dots.map(({ change }) => change)]
  const ticks = chartAlignedTicks(changes, 5)
  const from = Math.max(-1, ticks[0] ?? 0)
  const to = ticks.at(-1) ?? 0
  const line = Array.from({ length: 61 }, (_, index) => {
    const change = from + ((to - from) * index) / 60
    return { change, profit: current.units * (1 + change) * profitPerUnit + saved - current.profit }
  })
  const profitTicks = chartAlignedTicks(
    line.map(({ profit }) => profit),
    5,
  )

  return (
    <>
      <ChartPanelLegend
        items={[
          ...(shown === null ? [] : [{ label: t("Break-even"), color: breakEvenColor }]),
          ...cases.map(({ label, color }) => ({ label, color })),
        ]}
      />
      <ChartPanelFigure className="h-64 md:h-chart">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            aria-label={t("Change in gross profit for each change in units")}
            data={line}
            margin={{ top: 8, right: 16, bottom: 16, left: 8 }}
            onMouseMove={({ activeLabel }) => {
              const place = Number(activeLabel)
              const near = dots
                .map(({ label, change }) => ({ label, distance: Math.abs(change - place) }))
                .filter(({ distance }) => distance < (to - from) / 25)
                .sort((a, b) => a.distance - b.distance)
              onHoverChange?.(near[0]?.label ?? null)
            }}
            onMouseLeave={() => onHoverChange?.(null)}
          >
            <CartesianGrid {...chartGridProps} />
            <XAxis
              {...chartAxisProps}
              dataKey="change"
              type="number"
              domain={[from, to]}
              ticks={ticks.filter((tick) => tick >= from)}
              tickFormatter={percent}
              label={{
                ...chartReferenceLabel,
                value: t("Change in units sold"),
                position: "insideBottom",
                offset: -12,
              }}
            />
            <YAxis
              {...chartAxisProps}
              domain={[profitTicks[0] ?? 0, profitTicks.at(-1) ?? 0]}
              ticks={profitTicks}
              tickFormatter={(value: number) => formatSigned(value, formatMoneyCompact)}
              width={chartValueAxisWidth}
            />
            <ReferenceLine
              {...chartReferenceProps}
              y={0}
              label={{ ...chartReferenceLabel, value: t("Profit today"), position: "insideTopRight" }}
            />
            <Tooltip
              cursor={chartLineCursor}
              content={({ active, payload }) => {
                const point = payload?.[0]?.payload as (typeof line)[number] | undefined
                if (!active || !point) return null
                return (
                  <ChartTooltipFrame>
                    <ChartTooltipItem name="Units" value={percent(point.change)} />
                    <ChartTooltipItem name="Gross profit" value={gain(point.profit)} />
                  </ChartTooltipFrame>
                )
              }}
            />
            <Line
              dataKey="profit"
              dot={false}
              activeDot={false}
              isAnimationActive={false}
              stroke="var(--color-muted-foreground)"
              strokeWidth={2}
            />
            {[
              ...dots,
              ...(shown === null
                ? []
                : [{ label: t("Break-even"), color: breakEvenColor, change: shown, profit: 0 }]),
            ].map(({ label, color, change, profit }) => (
              <ReferenceDot
                key={label}
                x={change}
                y={profit}
                r={hovered === label ? 9 : 6}
                opacity={hovered === null || hovered === label ? 1 : 0.35}
                fill={color}
                stroke="var(--color-card)"
                strokeWidth={2}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </ChartPanelFigure>
    </>
  )
}
