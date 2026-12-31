import type { DecisionSummary } from "@workspace/contracts";
import { buttonVariants } from "@workspace/ui/components/button";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@workspace/ui/components/item";
import { t } from "@workspace/ui/lib/language";
import Link from "next/link";

/** The next step on the way to a first approved decision. One row, because the numbers matter more. */
export function FirstDecision({
  hasScenario,
  decisions,
}: {
  hasScenario: boolean;
  decisions: Pick<DecisionSummary, "id" | "status">[];
}) {
  const waiting = decisions.find(({ status }) => status === "proposed");
  const unfinished = waiting ?? decisions[0];
  const step = waiting
    ? {
        done: 3,
        title: t("get the decision approved"),
        description: t("An owner or admin reads the numbers, then approves or rejects it."),
        action: t("Open the decision"),
        href: `/decisions/${waiting.id}`,
      }
    : hasScenario
      ? {
          done: 2,
          title: t("write your first decision"),
          description: t("Say what to do and why, then send it for approval."),
          action: unfinished ? t("Finish the decision") : t("Choose a scenario"),
          href: unfinished ? `/decisions/${unfinished.id}` : "/scenarios",
        }
      : {
          done: 1,
          title: t("find a change worth testing"),
          description: t("See what moved your profit, then choose “Test a change” there."),
          action: t("See why profit changed"),
          href: "/profit",
        };
  return (
    <Item variant="muted" size="sm">
      <ItemContent>
        <ItemTitle>{t("Next: {title}", { title: step.title })}</ItemTitle>
        <ItemDescription>{step.description}</ItemDescription>
      </ItemContent>
      <ItemActions>
        <span className="text-muted-foreground">
          {t("{done} of 4 steps done.", { done: step.done })}
        </span>
        <Link href={step.href} className={buttonVariants({ size: "sm" })}>
          {step.action}
        </Link>
      </ItemActions>
    </Item>
  );
}
