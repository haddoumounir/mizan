"use client";

import { SubmitButton } from "@workspace/app/components/submit-button";
import { authClient } from "@workspace/app/lib/auth-client";
import { onSubmit } from "@workspace/app/lib/on-submit";
import { useSubmit } from "@workspace/app/lib/use-submit";
import { FieldError } from "@workspace/ui/components/field";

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
