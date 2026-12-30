import type { DecisionStatus } from "@workspace/contracts";

export const statusNames: Record<DecisionStatus, string> = {
  draft: "Draft",
  proposed: "Waiting for approval",
  approved: "Approved",
  rejected: "Rejected",
};
