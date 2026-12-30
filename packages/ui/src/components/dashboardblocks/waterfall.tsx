'use client'
// From @dashboardblocks/billing, made general: any labels, and totals below zero.

import {
  ChartTooltipFrame,
  ChartTooltipItem,
  type ChartValueFormatter,
  chartAxisProps,
  chartBarCursor,
  chartReferenceLabel,
  chartReferenceProps,
} from '@workspace/ui/components/dashboardblocks/chart'
import { ChartPanelFigure } from '@workspace/ui/components/dashboardblocks/chart-panel'
import {
  formatCurrency,
  formatSigned,
} from '@workspace/ui/lib/dashboardblocks/format'
import {
  Bar,
  BarChart,
  Cell,
  LabelList,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  type TooltipContentProps,
  type TooltipValueType as ValueType,
  XAxis,
  YAxis,
} from 'recharts'

type NameType = number | string

interface WaterfallStep {
  from: number
  kind: 'total' | 'increase' | 'decrease'
  label: string
  to: number
  /** Signed: negative for a decrease. */
  value: number
}

interface WaterfallChange {
  label: string
  value: number
}

/** From a first total, through what changed it, to the last total. */
function getWaterfallSteps(
  start: WaterfallChange,
  changes: WaterfallChange[],
  endLabel: string,
) {
  let running = start.value
  const steps: WaterfallStep[] = [{ ...start, from: 0, kind: 'total', to: running }]
  for (const { label, value } of changes) {
    const kind = value < 0 ? 'decrease' : 'increase'
    steps.push({ from: running, kind, label, to: running + value, value })
    running += value
  }
  steps.push({ from: 0, kind: 'total', label: endLabel, to: running, value: running })
  return steps
}

const MAX_WATERFALL_TICKS = 5

function getWaterfallScale(steps: WaterfallStep[]) {
  const levels = steps.flatMap((step) =>
    step.kind === 'total' ? [step.to] : [step.from, step.to],
  )
  const lowest = Math.min(...levels, Infinity)
  const highest = Math.max(...levels, 0)
  const span = highest - lowest || Math.abs(highest) || 1
  let unit = 10 ** Math.floor(Math.log10(span))
  // From zero, so that the totals keep their true proportions, unless the changes would be too
  // small to see. Below zero there is a loss to show, and bars still grow from zero.
  const floorFor = (step: number) =>
    lowest < 0
      ? Math.floor(lowest / step) * step
      : span < highest / 10
        ? Math.max(0, Math.floor((lowest - span * 0.75) / step) * step)
        : 0
  while ((highest - floorFor(unit)) / unit > MAX_WATERFALL_TICKS) unit *= 2
  const floor = floorFor(unit)
  const ceiling = floor + Math.ceil((highest - floor) / unit) * unit
  const ticks: number[] = []
  for (let tick = floor; tick <= ceiling; tick += unit) ticks.push(tick)
  return { ceiling, floor, ticks }
}

const waterfallColors: Record<WaterfallStep['kind'], string> = {
  decrease: 'var(--color-red-500)',
  increase: 'var(--color-emerald-500)',
  total: 'var(--color-muted-foreground)',
}

interface WaterfallRow extends WaterfallStep {
  display: string
  range: [number, number]
}

type WaterfallTooltipProps = Partial<
  Pick<TooltipContentProps<ValueType, NameType>, 'active' | 'payload'>
> & {
  formatter: ChartValueFormatter
  totalLabel: string
}

function WaterfallTooltip({ active, formatter, payload, totalLabel }: WaterfallTooltipProps) {
  const step = payload?.[0]?.payload as WaterfallRow | undefined
  if (!active || !step) return null
  return (
    <ChartTooltipFrame>
      <span className='font-medium'>{step.label}</span>
      {step.kind !== 'total' && (
        <ChartTooltipItem
          color={waterfallColors[step.kind]}
          name='Change'
          value={formatSigned(step.value, formatter)}
        />
      )}
      <ChartTooltipItem
        color={step.kind === 'total' ? waterfallColors.total : undefined}
        name={totalLabel}
        value={formatter(step.to)}
      />
    </ChartTooltipFrame>
  )
}

interface WaterfallProps {
  /** @default true */
  animated?: boolean
  className?: string
  /** Formats the axis and the labels beside each bar. */
  formatter?: ChartValueFormatter
  label: string
  steps: WaterfallStep[]
  /** Formats the values in the tooltip. */
  tooltipFormatter?: ChartValueFormatter
  /** What the totals count, such as `Profit`. */
  totalLabel: string
}

function Waterfall({
  animated = true,
  className,
  formatter = (value) => formatCurrency(value, { compact: true }),
  label,
  steps,
  tooltipFormatter = (value) => formatCurrency(value),
  totalLabel,
}: WaterfallProps) {
  const { ceiling, floor, ticks } = getWaterfallScale(steps)
  const starting = steps[0]
  const rows: WaterfallRow[] = steps.map((step) => ({
    ...step,
    display:
      step.kind === 'total' ? formatter(step.to) : formatSigned(step.value, formatter),
    range:
      step.kind === 'total'
        ? [Math.min(Math.max(floor, 0), step.to), Math.max(Math.max(floor, 0), step.to)]
        : [Math.min(step.from, step.to), Math.max(step.from, step.to)],
  }))

  return (
    <ChartPanelFigure className={className}>
      <ResponsiveContainer width='100%' height='100%'>
        <BarChart
          accessibilityLayer
          aria-label={label}
          data={rows}
          layout='vertical'
          margin={{ top: 20, right: 56, bottom: 0, left: 0 }}
          barCategoryGap='30%'
        >
          <XAxis
            {...chartAxisProps}
            allowDataOverflow
            domain={[floor, ceiling]}
            tickFormatter={formatter}
            ticks={ticks}
            type='number'
          />
          <YAxis {...chartAxisProps} dataKey='label' type='category' width={104} />
          <Tooltip
            content={(tooltipProps) => (
              <WaterfallTooltip
                {...tooltipProps}
                formatter={tooltipFormatter}
                totalLabel={totalLabel}
              />
            )}
            cursor={chartBarCursor}
          />
          {starting && (
            <ReferenceLine
              {...chartReferenceProps}
              x={starting.to}
              label={{ ...chartReferenceLabel, position: 'top', value: 'Start' }}
            />
          )}
          <Bar dataKey='range' isAnimationActive={animated} name={totalLabel} radius={3}>
            {rows.map((row) => (
              <Cell key={row.label} fill={waterfallColors[row.kind]} />
            ))}
            <LabelList
              dataKey='display'
              position='right'
              fill='var(--color-muted-foreground)'
              fontSize={12}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartPanelFigure>
  )
}

export { getWaterfallScale, getWaterfallSteps, Waterfall, waterfallColors }

export type { WaterfallChange, WaterfallProps, WaterfallStep }
