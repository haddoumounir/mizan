"use client";

import type { Overview } from "@workspace/contracts";
import {
  ChoroplethChart,
  type ChoroplethFeature,
  ChoroplethFeatureComponent,
  ChoroplethTooltip,
} from "@workspace/ui/components/charts/choropleth";
import { TooltipContent } from "@workspace/ui/components/charts/tooltip";
import { getKPIChange, KPIChange } from "@workspace/ui/components/dashboardblocks/kpi";
import { formatSigned } from "@workspace/ui/lib/dashboardblocks/format";
import { t, tl } from "@workspace/ui/lib/language";
import { formatMoney, formatMoneyCompact } from "@workspace/ui/lib/money";
import { useMemo, useState } from "react";
import { ChartLegend } from "@/components/chart-legend";
import { ChartList } from "@/components/chart-list";
import { findCountry, worldMap } from "@/lib/world-map";

const mixed = (color: string) => `color-mix(in oklab, var(${color}) 50%, var(--chart-scale-mix))`;
/** From how many percent profit changed, highest first. */
const steps = [
  { from: 15, label: "Up more than 15%", color: "var(--chart-positive)" },
  { from: 3, label: "Up", color: mixed("--chart-positive") },
  { from: -3, label: "About the same", color: "var(--chart-foreground-muted)" },
  { from: -15, label: "Down", color: mixed("--chart-negative") },
  {
    from: Number.NEGATIVE_INFINITY,
    label: "Down more than 15%",
    color: "var(--chart-negative)",
  },
];
const noSales = "var(--chart-scale-01)";
const mostRows = 6;

type Country = Overview["countries"][number];
const colorOf = ({ current, previous }: Country) => {
  const change = getKPIChange({ value: current, previous });
  // Nothing to compare with: sold there now, but not before.
  if (change === undefined) return "var(--chart-line-primary)";
  return steps.find(({ from }) => change >= from)?.color ?? noSales;
};

export default function CountryMap({
  countries,
  previous,
}: Pick<Overview, "countries" | "previous">) {
  // Files can name one country in two ways, such as Maroc and Morocco.
  const onMap = useMemo(() => {
    const found = new Map<ChoroplethFeature, Country>();
    for (const country of countries) {
      const shape = findCountry(country.name);
      if (!shape) continue;
      const known = found.get(shape);
      found.set(shape, {
        name: country.name,
        current: country.current + (known?.current ?? 0),
        previous: country.previous + (known?.previous ?? 0),
      });
    }
    return found;
  }, [countries]);
  const shapes = useMemo(() => [...onMap.keys()], [onMap]);
  const shown = countries.slice(0, mostRows);
  // Apart, so that leaving the map cannot undo the row that the pointer just reached.
  const [shapeHovered, setShapeHovered] = useState<ChoroplethFeature | null>(null);
  const [rowHovered, setRowHovered] = useState<number | null>(null);
  const nameHovered = rowHovered === null ? undefined : shown[rowHovered]?.name;
  const isUsed = new Set([...onMap.values()].map(colorOf));

  return (
    <div className="grid items-start gap-4 @2xl:grid-cols-[3fr_2fr]">
      {shapes.length > 0 && (
        // The list below says the same, for people who cannot see the map.
        <div
          aria-hidden
          data-slot="country-map"
          className="flex min-w-0 flex-col gap-4 [--map-shape:3/2] md:[--map-shape:2/1]"
        >
          <ChoroplethChart
            accessibility={false}
            aspectRatio="var(--map-shape)"
            className="overflow-hidden rounded-lg bg-muted/40"
            data={worldMap}
            fitTo={shapes}
          >
            <ChoroplethFeatureComponent
              getFeatureColor={(shape) => {
                const country = onMap.get(shape);
                return country ? colorOf(country) : noSales;
              }}
              hoveredFeature={nameHovered ? (findCountry(nameHovered) ?? null) : null}
              onHoverChange={setShapeHovered}
              stroke="var(--card)"
              strokeWidth={1}
            />
            <ChoroplethTooltip
              content={({ feature }) => {
                const country = onMap.get(feature);
                return (
                  <TooltipContent
                    title={country?.name ?? feature.properties.name}
                    rows={
                      country
                        ? [
                            {
                              color: colorOf(country),
                              // Short, for the box to fit beside the country.
                              label: t("Profit"),
                              value: formatMoney(country.current),
                            },
                            ...(previous
                              ? [
                                  {
                                    color: colorOf(country),
                                    label: t("Change"),
                                    value: formatSigned(
                                      country.current - country.previous,
                                      formatMoney,
                                    ),
                                  },
                                ]
                              : []),
                          ]
                        : [{ color: noSales, label: t("No sales"), value: "" }]
                    }
                  />
                );
              }}
            />
          </ChoroplethChart>
          {previous && (
            <ChartLegend
              items={steps
                .filter(({ color }) => isUsed.has(color))
                .map((step) => ({ ...step, label: tl(step.label) }))}
            />
          )}
        </div>
      )}
      <div className="flex min-w-0 flex-col gap-4">
        <ChartList
          label={t("Gross profit by country")}
          items={shown.map((country, index) => ({
            name: country.name,
            color: colorOf(country),
            value: formatMoneyCompact(country.current),
            detail: previous && (
              <KPIChange
                className="flex justify-end"
                comparison={t("the period before")}
                previous={country.previous}
                value={country.current}
                variant="short"
              />
            ),
            isHovered:
              rowHovered === null
                ? shapeHovered !== null && findCountry(country.name) === shapeHovered
                : rowHovered === index,
          }))}
          onHoverChange={setRowHovered}
        />
        {countries.length > shown.length && (
          <p className="text-sm text-muted-foreground">
            {t("And {count} more. Filter by country to see one of them.", {
              count: countries.length - shown.length,
            })}
          </p>
        )}
      </div>
    </div>
  );
}
