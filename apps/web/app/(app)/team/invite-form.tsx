"use client";

import { SubmitButton } from "@workspace/app/components/submit-button";
import { authClient } from "@workspace/app/lib/auth-client";
import { onSubmit } from "@workspace/app/lib/on-submit";
import { useSubmit } from "@workspace/app/lib/use-submit";
import { Field, FieldError, FieldGroup, FieldLabel } from "@workspace/ui/components/field";
import { Input } from "@workspace/ui/components/input";
import { toast } from "@workspace/ui/components/toast";
import { t } from "@workspace/ui/lib/language";
import { type GivenRole, RoleSelect } from "@/components/role-select";

export function InviteForm() {
  const { pending, error, submit } = useSubmit();
  return (
    <form
      className="max-w-sm"
      onSubmit={onSubmit((form, element) => {
        const email = String(form.get("email"));
        submit(
          () =>
            authClient.organization.inviteMember({
              email,
              role: form.get("role") as GivenRole,
            }),
          () => {
            element.reset();
            toast.add({ title: t("Invitation sent to {email}", { email }), type: "success" });
          },
        );
      })}
    >
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="email">{t("Email")}</FieldLabel>
          <Input id="email" name="email" type="email" autoComplete="off" required />
        </Field>
        <Field>
          <FieldLabel htmlFor="role">{t("Role")}</FieldLabel>
          <RoleSelect id="role" name="role" defaultValue="member" />
        </Field>
        <FieldError>{error}</FieldError>
        <SubmitButton pending={pending} className="self-start">
          {t("Send invitation")}
        </SubmitButton>
      </FieldGroup>
    </form>
  );
}
