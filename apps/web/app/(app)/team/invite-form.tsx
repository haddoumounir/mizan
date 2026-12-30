"use client";

import { Field, FieldError, FieldGroup, FieldLabel } from "@workspace/ui/components/field";
import { Input } from "@workspace/ui/components/input";
import { toast } from "@workspace/ui/components/toast";
import { type GivenRole, RoleSelect } from "@/components/role-select";
import { SubmitButton } from "@/components/submit-button";
import { authClient } from "@/lib/auth-client";
import { onSubmit } from "@/lib/on-submit";
import { useSubmit } from "@/lib/use-submit";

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
            toast.add({ title: `Invitation sent to ${email}`, type: "success" });
          },
        );
      })}
    >
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input id="email" name="email" type="email" autoComplete="off" required />
        </Field>
        <Field>
          <FieldLabel htmlFor="role">Role</FieldLabel>
          <RoleSelect id="role" name="role" defaultValue="member" />
        </Field>
        <FieldError>{error}</FieldError>
        <SubmitButton pending={pending} className="self-start">
          Send invitation
        </SubmitButton>
      </FieldGroup>
    </form>
  );
}
