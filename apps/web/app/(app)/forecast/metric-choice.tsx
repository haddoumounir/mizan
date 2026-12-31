"use client";

import { ForecastMetric, type ForecastQuery, metricLabels } from "@workspace/contracts";
import { ToggleGroup, ToggleGroupItem } from "@workspace/ui/components/toggle-group";
import { t, tl } from "@workspace/ui/lib/language";
import { useRouter } from "next/navigation";
import { toSearch } from "@/lib/sales-query";

export function MetricChoice({ query }: { query: ForecastQuery }) {
  const router = useRouter();
  return (
    <ToggleGroup
      aria-label={t("What to forecast")}
      variant="outline"
      size="sm"
      spacing={0}
      value={[query.metric]}
      onValueChange={([metric]) =>
        metric &&
        router.push(`/forecast?${toSearch({ ...query, metric: ForecastMetric.parse(metric) })}`, {
          scroll: false,
        })
      }
    >
      {ForecastMetric.options.map((metric) => (
        <ToggleGroupItem key={metric} value={metric}>
          {tl(metricLabels[metric])}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
