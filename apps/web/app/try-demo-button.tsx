"use client";

import { SubmitButton } from "@workspace/app/components/submit-button";
import { authClient } from "@workspace/app/lib/auth-client";
import { useSubmit } from "@workspace/app/lib/use-submit";
import { FieldError } from "@workspace/ui/components/field";
import { useRouter } from "next/navigation";

/** Opens a company with made-up sales, for this visitor only. */
export function TryDemoButton() {
  const router = useRouter();
  const { pending, error, submit } = useSubmit();
  return (
    <>
      <SubmitButton
        type="button"
        size="lg"
        pending={pending}
        onClick={() =>
          submit(
            async () => {
              const { error } = await authClient.signIn.anonymous();
              // The limit is per hour, not per minute like the one for signing in.
              return error?.status === 429
                ? { error: { message: "You opened several demos already. Try again in an hour." } }
                : { error };
            },
            () => router.push("/overview"),
          )
        }
      >
        {pending ? "Preparing your demo…" : "Try the demo"}
      </SubmitButton>
      <FieldError className="order-last basis-full">{error}</FieldError>
    </>
  );
}
