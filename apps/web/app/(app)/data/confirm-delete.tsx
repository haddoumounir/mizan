"use client";

import { ConfirmButton } from "@workspace/app/components/confirm-button";
import { api } from "@workspace/app/lib/api";
import { toast } from "@workspace/ui/components/toast";
import { t } from "@workspace/ui/lib/language";

export function ConfirmDelete() {
  return (
    <div>
      <ConfirmButton
        label={t("Delete all sales")}
        title={t("Delete all sales of this company?")}
        description={t(
          "Every sale, product, store and past import is removed for the whole team. This cannot be undone.",
        )}
        request={() => api("DELETE", "/sales")}
        onDone={() => toast.add({ title: t("All sales were deleted"), type: "success" })}
      />
    </div>
  );
}
