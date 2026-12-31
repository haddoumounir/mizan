"use client";

import { ConfirmButton } from "@workspace/app/components/confirm-button";
import { authClient } from "@workspace/app/lib/auth-client";
import { useSubmit } from "@workspace/app/lib/use-submit";
import type { CompanyRole } from "@workspace/contracts";
import { Button } from "@workspace/ui/components/button";
import { FieldError } from "@workspace/ui/components/field";
import { toast } from "@workspace/ui/components/toast";
import { t, tl } from "@workspace/ui/lib/language";
import { type GivenRole, RoleSelect } from "@/components/role-select";
import { roleNames } from "@/lib/roles";

export function MemberActions({
  memberId,
  role,
  name,
}: {
  memberId: string;
  role: CompanyRole;
  name: string;
}) {
  const { pending, error, submit } = useSubmit();
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <RoleSelect
        aria-label={t("Role of {name}", { name })}
        value={role}
        disabled={pending}
        onChange={(event) => {
          const next = event.target.value as GivenRole;
          submit(
            () => authClient.organization.updateMemberRole({ memberId, role: next }),
            () =>
              toast.add({
                title: t("{name} is now {value}", { name, value: tl(roleNames[next]) }),
                type: "success",
              }),
          );
        }}
      />
      <FieldError>{error}</FieldError>
      <ConfirmButton
        size="sm"
        label={t("Remove")}
        title={t("Remove {name}?", { name })}
        description={t(
          "They lose access to this company's data at once. Their Mizan account stays.",
        )}
        request={() => authClient.organization.removeMember({ memberIdOrEmail: memberId })}
      />
    </div>
  );
}

export function CancelInvitation({ invitationId, email }: { invitationId: string; email: string }) {
  const { pending, error, submit } = useSubmit();
  return (
    <div className="flex items-center gap-2">
      <FieldError>{error}</FieldError>
      <Button
        variant="outline"
        size="sm"
        disabled={pending}
        aria-label={t("Cancel the invitation for {email}", { email })}
        onClick={() => submit(() => authClient.organization.cancelInvitation({ invitationId }))}
      >
        {t("Cancel")}
      </Button>
    </div>
  );
}
