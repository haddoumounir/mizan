import { Alert02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { isBelowLimit, type MarginCheck } from "@workspace/contracts";
import { Alert, AlertDescription, AlertTitle } from "@workspace/ui/components/alert";
import { formatPercent } from "@workspace/ui/lib/dashboardblocks/format";
import { t } from "@workspace/ui/lib/language";
import Link from "next/link";
import { toSearch } from "@/lib/sales-query";

const oneDecimal = { maximumFractionDigits: 1 };

/** Says where the margin fell below what the company accepts, and leads to the reason. */
export function MarginWarning({ limits }: { limits: MarginCheck[] }) {
  const below = limits.filter(isBelowLimit);
  if (!below.length) return null;
  return (
    <Alert variant="destructive">
      <HugeiconsIcon icon={Alert02Icon} aria-hidden />
      <AlertTitle>{t("The margin of the last 30 days is below your limit")}</AlertTitle>
      <AlertDescription>
        <ul className="flex flex-col gap-1">
          {below.map(({ category, lowest, margin }) => (
            <li key={category}>
              {t("{category}: {margin}, and your limit is {lowest}.", {
                category: category ?? t("All sales"),
                margin: formatPercent(margin ?? 0, oneDecimal),
                lowest: formatPercent(lowest, oneDecimal),
              })}{" "}
              <Link href={`/profit?${toSearch({ range: "30d", category: category ?? undefined })}`}>
                {t("See why")}
              </Link>
            </li>
          ))}
        </ul>
      </AlertDescription>
    </Alert>
  );
}
