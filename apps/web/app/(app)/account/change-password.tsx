"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/card";
import { FieldError, FieldGroup } from "@workspace/ui/components/field";
import { toast } from "@workspace/ui/components/toast";
import { PasswordField } from "@/components/password-field";
import { SubmitButton } from "@/components/submit-button";
import { authClient } from "@/lib/auth-client";
import { onSubmit } from "@/lib/on-submit";
import { useSubmit } from "@/lib/use-submit";

export function ChangePassword() {
  const { pending, error, submit } = useSubmit();
  return (
    <Card>
      <CardHeader>
        <CardTitle>Password</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          className="max-w-sm"
          onSubmit={onSubmit((form, element) =>
            submit(
              () =>
                authClient.changePassword({
                  currentPassword: String(form.get("current")),
                  newPassword: String(form.get("new")),
                  revokeOtherSessions: true,
                }),
              () => {
                element.reset();
                toast.add({
                  title: "Password changed. Your other devices were signed out.",
                  type: "success",
                });
              },
            ),
          )}
        >
          <FieldGroup>
            <PasswordField id="current" label="Current password" />
            <PasswordField id="new" label="New password" isNew />
            <FieldError>{error}</FieldError>
            <SubmitButton pending={pending} className="self-start">
              Change password
            </SubmitButton>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
