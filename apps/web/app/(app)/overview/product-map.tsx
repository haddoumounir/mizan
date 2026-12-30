"use client";

import { margin, type Overview } from "@workspace/contracts";
import { TooltipContent } from "@workspace/ui/components/charts/tooltip";
import {
  TreemapCells,
  TreemapChart,
  TreemapLabels,
  TreemapTooltip,
} from "@workspace/ui/components/charts/treemap";
import { formatCount, formatPercent } from "@workspace/ui/lib/dashboardblocks/format";
import { ChartLegend } from "@/components/chart-legend";
import { QuestionCard } from "@/components/question-card";
import { withOwnNames } from "./own-names";

/** One hue, from light to dark. */
const shades = [1, 2, 3, 4, 5].map((step) => `var(--chart-${step})`);

export function ProductMap({ products }: Overview) {
  const rows = withOwnNames(products).map((product) => ({
    ...product,
    margin: margin(product) ?? 0,
  }));
  const margins = rows.map((row) => row.margin);
  const lowest = Math.min(...margins);
  const highest = Math.max(...margins);
  const shadeOf = (value: number) => {
    const place = highest > lowest ? (value - lowest) / (highest - lowest) : 1;
    return shades[Math.min(shades.length - 1, Math.floor(place * shades.length))];
  };
  const edge = (step: number) =>
    formatPercent(lowest + ((highest - lowest) * step) / shades.length, {
      maximumFractionDigits: 0,
    });
  const categories = [...new Set(rows.map(({ category }) => category))];
  return (
    <QuestionCard
      className="flex-1"
      title="Best sellers and their margin"
      question="Where do you sell a lot but keep little? Look for large, light areas: size is revenue, darker is a higher margin."
    >
      {rows.length > 0 ? (
        <>
          <ChartLegend
            items={shades.map((color, step) => ({
              color,
              label: `${edge(step)} – ${edge(step + 1)}`,
            }))}
          />
          <TreemapChart
            accessibility={{ label: "Revenue by product", table: "toggle" }}
            aspectRatio="auto"
            className="h-80 md:h-chart xl:h-auto xl:min-h-chart xl:flex-1"
            data={{
              name: "All products",
              children: categories.map((category) => ({
                name: category,
                children: rows
                  .filter((row) => row.category === category)
                  .map((row) => ({
                    name: row.name,
                    value: row.revenue,
                    color: shadeOf(row.margin),
                  })),
              })),
            }}
            fade={0}
            formatOptions={{ notation: "compact", maximumFractionDigits: 1 }}
          >
            <TreemapCells />
            <TreemapLabels />
            <TreemapTooltip
              content={({ name, parentName, formattedValue, shareOfTotal, color }) => {
                const product = rows.find(
                  (row) => row.name === name && row.category === parentName,
                );
                return (
                  <TooltipContent
                    title={name}
                    rows={[
                      { color, label: "Revenue", value: formattedValue },
                      { color, label: "Share of these", value: formatPercent(shareOfTotal) },
                      ...(product
                        ? [
                            { color, label: "Margin", value: formatPercent(product.margin) },
                            {
                              color,
                              label: "Gross profit",
                              value: formatCount(product.profit),
                            },
                          ]
                        : []),
                    ]}
                  />
                );
              }}
            />
          </TreemapChart>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">Nothing was sold in this period.</p>
      )}
    </QuestionCard>
  );
}
