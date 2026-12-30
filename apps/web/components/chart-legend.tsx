"use client";

import {
  Legend,
  LegendItem,
  LegendLabel,
  LegendMarker,
} from "@workspace/ui/components/charts/legend";

export const ChartLegend = ({ items }: { items: { label: string; color: string }[] }) => (
  <Legend
    className="flex-row flex-wrap gap-x-4 gap-y-1"
    items={items.map((item) => ({ ...item, value: 0 }))}
  >
    <LegendItem className="flex cursor-default items-center gap-2 px-0 py-0 data-hovered:bg-transparent">
      <LegendMarker />
      <LegendLabel className="text-xs text-muted-foreground" />
    </LegendItem>
  </Legend>
);
