"use client";

import { FieldError } from "@workspace/ui/components/field";
import { SubmitButton } from "@/components/submit-button";
import { authClient } from "@/lib/auth-client";
import { onSubmit } from "@/lib/on-submit";
import { useSubmit } from "@/lib/use-submit";

export function AcceptInvitation({ invitationId }: { invitationId: string }) {
  const { pending, error, submit } = useSubmit();
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={onSubmit(() =>
        submit(
          () => authClient.organization.acceptInvitation({ invitationId }),
          () => window.location.assign("/overview"),
        ),
      )}
    >
      <FieldError>{error}</FieldError>
      <SubmitButton pending={pending}>Accept invitation</SubmitButton>
    </form>
  );
}
