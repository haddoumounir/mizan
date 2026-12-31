import type { DecisionStatus } from "@workspace/contracts";
import { Stepper, StepperIndicator, StepperItem } from "@workspace/ui/components/reui/stepper";
import { t, tl } from "@workspace/ui/lib/language";
import { statusNames } from "@/lib/decisions";

const steps = [1, 2, 3];
/** The step each status is on, and what happens next. */
const stages: Record<DecisionStatus, { step: number; next: string }> = {
  draft: { step: 1, next: "Say what to do and why, then send it." },
  rejected: { step: 1, next: "Change it, then send it again." },
  proposed: { step: 2, next: "An owner or admin reads it and answers." },
  approved: { step: 3, next: "It can no longer change." },
};

/** Where a decision is on its way to an approval, and what happens next. */
export function DecisionStages({ status }: { status: DecisionStatus }) {
  const { step, next } = stages[status];
  return (
    <div className="flex flex-col gap-3 text-center text-sm">
      {/* The text below says the same. */}
      <Stepper aria-hidden value={step} className="flex">
        {steps.map((step) => (
          <StepperItem key={step} step={step} className="flex-1">
            <StepperIndicator className="h-2 w-full rounded-none bg-border transition-colors duration-500" />
          </StepperItem>
        ))}
      </Stepper>
      <div className="flex flex-col gap-1">
        <p className="font-medium tabular-nums">
          <span className="text-muted-foreground">
            {t("Step {step} of {length}:", { step, length: steps.length })}
          </span>{" "}
          {tl(statusNames[status])}
        </p>
        <p className="text-xs text-muted-foreground">{tl(next)}</p>
      </div>
    </div>
  );
}
