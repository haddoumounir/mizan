"use client";

import { ConfirmButton } from "@workspace/app/components/confirm-button";
import { authClient } from "@workspace/app/lib/auth-client";
import { useSubmit } from "@workspace/app/lib/use-submit";
import { Button } from "@workspace/ui/components/button";
import { FieldError } from "@workspace/ui/components/field";

export function UserActions({
  userId,
  name,
  blocked,
  siteAdmin,
}: {
  userId: string;
  name: string;
  blocked: boolean;
  siteAdmin: boolean;
}) {
  const { pending, error, submit } = useSubmit();
  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <FieldError>{error}</FieldError>
      {siteAdmin ? (
        <Button
          variant="outline"
          size="sm"
          disabled={pending}
          onClick={() => submit(() => authClient.admin.setRole({ userId, role: "user" }))}
        >
          Remove site admin
        </Button>
      ) : (
        <ConfirmButton
          size="sm"
          label="Make site admin"
          title={`Make ${name} a site admin?`}
          description="They will be able to see everyone's email and block any account, including yours."
          request={() => authClient.admin.setRole({ userId, role: "admin" })}
        />
      )}
      {blocked ? (
        <Button
          variant="outline"
          size="sm"
          disabled={pending}
          onClick={() => submit(() => authClient.admin.unbanUser({ userId }))}
        >
          Unblock
        </Button>
      ) : (
        <ConfirmButton
          size="sm"
          label="Block"
          title={`Block ${name}?`}
          description="They are signed out everywhere and cannot sign in until you unblock them."
          request={() => authClient.admin.banUser({ userId })}
        />
      )}
    </div>
  );
}
