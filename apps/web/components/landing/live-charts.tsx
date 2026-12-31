"use client";

import {
  caseLabels,
  caseNames,
  type ProfitParts,
  type ScenarioResult,
  simulate,
} from "@workspace/contracts";
import { BreakEvenChart } from "@workspace/ui/components/break-even-chart";
import { Field, FieldTitle } from "@workspace/ui/components/field";
import { Slider } from "@workspace/ui/components/slider";
import { formatSigned } from "@workspace/ui/lib/dashboardblocks/format";
import { t, tl } from "@workspace/ui/lib/language";
import { formatMoney } from "@workspace/ui/lib/money";
import { useId, useState } from "react";
import { KpiList } from "@/app/(app)/overview/kpi-list";
import { ProductTreemap } from "@/app/(app)/overview/product-map";
import { ProfitOverTime } from "@/app/(app)/overview/trend-charts";
import { ProfitFlow } from "@/app/(app)/profit/profit-charts";
import { ChartList } from "@/components/chart-list";
import { caseColors } from "@/components/scenario-outcome";
import { causes } from "@/lib/causes";
import { breakEvenText } from "@/lib/words";
import { change, inWords, overview } from "./shop";

const signed = (value: number) => formatSigned(Math.round(value), formatMoney);
const colorOf = (value: number) => (value < 0 ? "var(--chart-negative)" : "var(--chart-positive)");

export const LiveOverview = () => (
  <div className="grid gap-3 *:fill-mode-both *:duration-700 *:last:delay-300 motion-safe:*:animate-in motion-safe:*:fade-in motion-safe:*:slide-in-from-bottom-10 xl:grid-cols-3">
    <ProfitOverTime {...overview} />
    {/* Left out on phones, where it would be one more screen to scroll past. */}
    <div className="grid min-w-0 max-sm:hidden">
      <KpiList {...overview} />
    </div>
  </div>
);

const moved = (Object.keys(causes) as (keyof ProfitParts)[]).filter(
  (part) => change.parts[part] !== 0,
);

export function LiveCauses() {
  const [hovered, setHovered] = useState<string | null>(null);
  return (
    <>
      <div className="flex h-80 flex-col md:h-60">
        <ProfitFlow change={change} hovered={hovered} onHoverChange={setHovered} />
      </div>
      <ChartList
        label={t("What changed gross profit")}
        items={moved.map((part) => ({
          name: tl(causes[part].label),
          color: colorOf(change.parts[part]),
          value: signed(change.parts[part]),
          isHovered: hovered === tl(causes[part].label),
        }))}
        onHoverChange={(index) => {
          const part = index === null ? undefined : moved[index];
          setHovered(part ? tl(causes[part].label) : null);
        }}
      />
    </>
  );
}

export const LiveSellers = () => <ProductTreemap products={inWords(overview.products)} />;

export const testPrice = (price: number) =>
  simulate(change, { price, cost: 0, discount: 0, sensitivity: 1.5 });

export function PriceSlider({
  price,
  onPriceChange,
}: {
  price: number;
  onPriceChange: (price: number) => void;
}) {
  const id = useId();
  return (
    <Field>
      <div className="flex items-baseline justify-between gap-3">
        <FieldTitle id={id}>{t("Move the price")}</FieldTitle>
        <output className="text-2xl font-medium tabular-nums">
          {formatSigned(price, String)}%
        </output>
      </div>
      <Slider
        aria-labelledby={id}
        min={-10}
        max={10}
        step={0.5}
        value={[price]}
        onValueChange={(value) => onPriceChange(Array.isArray(value) ? (value[0] ?? 0) : value)}
      />
    </Field>
  );
}

interface Hover {
  hovered: string | null;
  onHoverChange: (label: string | null) => void;
}

export const PriceChart = ({ result, ...hover }: { result: ScenarioResult } & Hover) => (
  <BreakEvenChart
    current={change.current}
    breakEven={result.breakEven}
    {...hover}
    cases={caseNames.map((name) => ({
      label: tl(caseLabels[name]),
      color: caseColors[name],
      ...result.cases[name],
    }))}
  />
);

export const PriceCases = ({
  result,
  hovered,
  onHoverChange,
}: { result: ScenarioResult } & Hover) => (
  <ChartList
    label={t("Change in gross profit")}
    items={caseNames.map((name) => ({
      name: tl(caseLabels[name]),
      color: caseColors[name],
      value: signed(result.cases[name].profit - change.current.profit),
      isHovered: hovered === tl(caseLabels[name]),
    }))}
    onHoverChange={(index) => {
      const name = index === null ? undefined : caseNames[index];
      onHoverChange(name ? tl(caseLabels[name]) : null);
    }}
  />
);

export function LivePrice() {
  const [price, setPrice] = useState(3);
  const [hovered, setHovered] = useState<string | null>(null);
  const result = testPrice(price);
  return (
    <>
      <PriceSlider price={price} onPriceChange={setPrice} />
      {/* Two lines of room, so that a longer sentence does not push the chart down. */}
      <p aria-live="polite" className="min-h-11 text-base font-medium">
        {breakEvenText(result)}
      </p>
      <PriceChart result={result} hovered={hovered} onHoverChange={setHovered} />
      <PriceCases result={result} hovered={hovered} onHoverChange={setHovered} />
    </>
  );
}
