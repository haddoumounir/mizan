"use client";

import type { DecisionSummary } from "@workspace/contracts";
import {
  Checklist1,
  type Checklist1Props,
} from "@workspace/ui/components/dashboardblocks/checklist/checklist-01";
import { useRouter } from "next/navigation";

/** The way from imported sales to an approved decision, for a company that has not been there yet. */
export function FirstDecision({
  hasScenario,
  decisions,
}: {
  hasScenario: boolean;
  decisions: Pick<DecisionSummary, "id" | "status">[];
}) {
  const router = useRouter();
  const waiting = decisions.find(({ status }) => status === "proposed");
  const unfinished = waiting ?? decisions[0];
  const steps = [
    {
      id: "sales",
      title: "Add your sales",
      description: "Mizan reads what you sold, for how much, and what it cost you.",
      done: true,
    },
    {
      id: "scenario",
      title: "Find a change worth testing",
      description:
        "Profit change shows what moved your profit. Choose “Test a change” there, and save the scenario you like.",
      action: "See why profit changed",
      href: "/profit",
      done: hasScenario,
    },
    {
      id: "decision",
      title: "Write the decision",
      description: "Say what to do and why, then send it for approval.",
      action: unfinished ? "Finish the decision" : "Choose a scenario",
      href: unfinished ? `/decisions/${unfinished.id}` : "/scenarios",
      done: Boolean(waiting),
    },
    {
      id: "approval",
      title: "Get it approved",
      description: "An owner or admin reads the numbers, then approves or rejects it.",
      action: "Open the decision",
      href: unfinished ? `/decisions/${unfinished.id}` : "/decisions",
      done: false,
    },
  ];
  const current = steps.findIndex(({ done }) => !done);
  const states = steps.map(
    ({ done }, index): NonNullable<Checklist1Props["steps"]>[number]["state"] =>
      done ? "done" : index === current ? "current" : "todo",
  );
  return (
    <Checklist1
      // The block keeps its own copy of the steps, so new ones need a new block.
      key={states.join()}
      title="Make your first decision"
      steps={steps.map(({ id, title, description, action }, index) => ({
        id,
        title,
        description,
        // Only the current step has a button: the later ones have nothing to open yet.
        action: index === current ? action : undefined,
        state: states[index] ?? "todo",
      }))}
      onAction={(id) => {
        const href = steps.find((step) => step.id === id)?.href;
        if (href) router.push(href);
      }}
    />
  );
}
