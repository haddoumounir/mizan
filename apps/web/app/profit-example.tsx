"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { getWaterfallSteps, Waterfall } from "@workspace/ui/components/dashboardblocks/waterfall";
import { formatCompact, formatCount } from "@workspace/ui/lib/dashboardblocks/format";

/** The same story as the demo data. */
const steps = getWaterfallSteps(
  { label: "Before", value: 511_000 },
  [
    { label: "Price", value: -54_000 },
    { label: "Unit cost", value: -61_000 },
    { label: "Volume", value: 33_000 },
  ],
  "Now",
);

export function ProfitExample() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Gross profit fell 16%. Why?</CardTitle>
        <CardDescription>
          An example shop: it sold more, but at lower prices and higher costs.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Waterfall
          className="h-64"
          animated={false}
          label="Example: gross profit before and now, and what changed it"
          totalLabel="Gross profit"
          steps={steps}
          formatter={formatCompact}
          tooltipFormatter={formatCount}
        />
      </CardContent>
    </Card>
  );
}
