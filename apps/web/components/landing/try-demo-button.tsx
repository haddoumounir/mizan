"use client";

import { SubmitButton } from "@workspace/app/components/submit-button";
import { authClient } from "@workspace/app/lib/auth-client";
import { useSubmit } from "@workspace/app/lib/use-submit";
import { toast } from "@workspace/ui/components/toast";
import { t } from "@workspace/ui/lib/language";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Opens a company with made-up sales, for this visitor only. */
export function TryDemoButton({ className }: { className?: string }) {
  const router = useRouter();
  const { pending, error, submit } = useSubmit();
  // Not under the button, because it is also used where there is no room for a sentence.
  useEffect(() => {
    if (error) toast.add({ title: error, type: "error" });
  }, [error]);
  return (
    <SubmitButton
      type="button"
      className={className}
      pending={pending}
      onClick={() =>
        submit(
          async () => {
            const { error } = await authClient.signIn.anonymous();
            // The limit is per hour, not per minute like the one for signing in.
            return error?.status === 429
              ? {
                  error: {
                    message: t("You tried Mizan several times already. Try again in an hour."),
                  },
                }
              : { error };
          },
          () => router.push("/overview"),
        )
      }
    >
      {pending ? t("Opening Mizan…") : t("Try Mizan")}
    </SubmitButton>
  );
}
