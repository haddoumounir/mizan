"use client";

import type { OverviewRange } from "@workspace/contracts";
import { DateRangePicker } from "@workspace/ui/components/dashboardblocks/dashboard-header";
import { useRouter } from "next/navigation";

export function RangePicker({ range, lastDay }: { range: OverviewRange; lastDay: string }) {
  const router = useRouter();
  return (
    <DateRangePicker
      presets={["30d", "90d", "12m"] satisfies OverviewRange[]}
      today={new Date(lastDay)}
      value={range}
      onValueChange={(next) => router.push(`/overview?range=${next}`, { scroll: false })}
    />
  );
}
