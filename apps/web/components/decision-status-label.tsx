import type { DecisionStatus } from "@workspace/contracts";
import {
  StatusLabel,
  type StatusTone,
} from "@workspace/ui/components/dashboardblocks/status-label";
import { tl } from "@workspace/ui/lib/language";
import { statusNames } from "@/lib/decisions";

const tones: Record<DecisionStatus, StatusTone> = {
  draft: "neutral",
  proposed: "info",
  approved: "good",
  rejected: "bad",
};

export const DecisionStatusLabel = ({ status }: { status: DecisionStatus }) => (
  <StatusLabel tone={tones[status]}>{tl(statusNames[status])}</StatusLabel>
);
