"use client";

import { ConfirmButton } from "@workspace/app/components/confirm-button";
import { api } from "@workspace/app/lib/api";
import { toast } from "@workspace/ui/components/toast";

export function ConfirmDelete() {
  return (
    <div>
      <ConfirmButton
        label="Delete all sales"
        title="Delete all sales of this company?"
        description="Every sale, product, store and past import is removed for the whole team. This cannot be undone."
        request={() => api("DELETE", "/sales")}
        onDone={() => toast.add({ title: "All sales were deleted", type: "success" })}
      />
    </div>
  );
}
