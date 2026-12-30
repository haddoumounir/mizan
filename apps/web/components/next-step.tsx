import { ArrowRight02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { buttonVariants } from "@workspace/ui/components/button";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@workspace/ui/components/item";
import Link from "next/link";

/** Says what to do after reading this page, and takes people there. */
export function NextStep({
  title,
  description,
  href,
  action,
}: {
  title: string;
  description: string;
  href: string;
  action: string;
}) {
  return (
    <Item variant="muted">
      <ItemContent className="basis-full sm:basis-0">
        <ItemTitle>{title}</ItemTitle>
        <ItemDescription className="line-clamp-none">{description}</ItemDescription>
      </ItemContent>
      <ItemActions>
        <Link href={href} className={buttonVariants({ size: "sm" })}>
          {action}
          <HugeiconsIcon
            icon={ArrowRight02Icon}
            aria-hidden
            data-icon="inline-end"
            className="rtl:rotate-180"
          />
        </Link>
      </ItemActions>
    </Item>
  );
}
