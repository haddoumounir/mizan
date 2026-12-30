import type { DecisionSummary } from "@workspace/contracts";
import { buttonVariants } from "@workspace/ui/components/button";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@workspace/ui/components/item";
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
        title: "get the decision approved",
        description: "An owner or admin reads the numbers, then approves or rejects it.",
        action: "Open the decision",
        href: `/decisions/${waiting.id}`,
      }
    : hasScenario
      ? {
          done: 2,
          title: "write your first decision",
          description: "Say what to do and why, then send it for approval.",
          action: unfinished ? "Finish the decision" : "Choose a scenario",
          href: unfinished ? `/decisions/${unfinished.id}` : "/scenarios",
        }
      : {
          done: 1,
          title: "find a change worth testing",
          description: "See what moved your profit, then choose “Test a change” there.",
          action: "See why profit changed",
          href: "/profit",
        };
  return (
    <Item variant="muted" size="sm">
      <ItemContent>
        <ItemTitle>Next: {step.title}</ItemTitle>
        <ItemDescription>{step.description}</ItemDescription>
      </ItemContent>
      <ItemActions>
        <span className="text-muted-foreground">{step.done} of 4 steps done.</span>
        <Link href={step.href} className={buttonVariants({ size: "sm" })}>
          {step.action}
        </Link>
      </ItemActions>
    </Item>
  );
}
