import type { DecisionStatus } from "@workspace/contracts";
import { StepRail, StepRailItem } from "@workspace/ui/components/dashboardblocks/checklist";
import { statusNames } from "@/lib/decisions";

/** How many stages are behind each status. */
const passed: Record<DecisionStatus, number> = { draft: 0, rejected: 0, proposed: 1, approved: 3 };

/** Where a decision is on its way to an approval, and what happens next. */
export function DecisionStages({ status }: { status: DecisionStatus }) {
  const stages = [
    status === "rejected"
      ? { title: statusNames.rejected, description: "Change it, then send it again." }
      : { title: statusNames.draft, description: "Say what to do and why, then send it." },
    { title: statusNames.proposed, description: "An owner or admin reads it and answers." },
    { title: statusNames.approved, description: "It can no longer change." },
  ];
  return (
    <div className="@container">
      <StepRail aria-label="Stages of this decision">
        {stages.map(({ title, description }, index) => (
          <StepRailItem
            key={title}
            index={index + 1}
            title={title}
            description={description}
            state={index < passed[status] ? "done" : index === passed[status] ? "current" : "todo"}
          />
        ))}
      </StepRail>
    </div>
  );
}
