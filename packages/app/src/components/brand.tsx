import { BalanceScaleIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";

export function Brand({ name = "Mizan" }: { name?: string }) {
  return (
    <Link href="/" className="flex items-center gap-2 font-medium">
      <span className="flex size-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
        <HugeiconsIcon icon={BalanceScaleIcon} size={16} aria-hidden />
      </span>
      {name}
    </Link>
  );
}
