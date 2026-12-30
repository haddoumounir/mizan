"use client";

import { Button } from "@workspace/ui/components/button";
import { FieldDescription, FieldError, FieldGroup } from "@workspace/ui/components/field";
import { toast } from "@workspace/ui/components/toast";
import { authClient } from "@/lib/auth-client";
import { onSubmit } from "@/lib/on-submit";
import { useSubmit } from "@/lib/use-submit";
import { CodeField } from "./code-field";
import { SubmitButton } from "./submit-button";

/** Confirms a new account's email, which also signs the person in. */
export function VerifyEmailForm({ email, goTo }: { email: string; goTo: string }) {
  const { pending, error, submit } = useSubmit();
  return (
    <form
      onSubmit={onSubmit((form) =>
        submit(
          () => authClient.emailOtp.verifyEmail({ email, otp: String(form.get("code")) }),
          () => window.location.assign(goTo),
        ),
      )}
    >
      <FieldGroup>
        <FieldDescription>We sent a 6-digit code to {email}.</FieldDescription>
        <CodeField label="Code" />
        <FieldError>{error}</FieldError>
        <SubmitButton pending={pending}>Confirm email</SubmitButton>
        <Button
          variant="link"
          disabled={pending}
          onClick={() =>
            submit(
              () => authClient.emailOtp.sendVerificationOtp({ email, type: "email-verification" }),
              () => toast.add({ title: "New code sent", type: "success" }),
            )
          }
        >
          Send a new code
        </Button>
      </FieldGroup>
    </form>
  );
}
