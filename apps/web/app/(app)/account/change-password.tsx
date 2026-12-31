"use client";

import { PasswordField } from "@workspace/app/components/password-field";
import { SubmitButton } from "@workspace/app/components/submit-button";
import { authClient } from "@workspace/app/lib/auth-client";
import { onSubmit } from "@workspace/app/lib/on-submit";
import { useSubmit } from "@workspace/app/lib/use-submit";
import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/card";
import { FieldError, FieldGroup } from "@workspace/ui/components/field";
import { toast } from "@workspace/ui/components/toast";
import { t } from "@workspace/ui/lib/language";
import { useState } from "react";

export function ChangePassword() {
  const [changes, setChanges] = useState(0);
  const { pending, error, submit } = useSubmit();
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("Password")}</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          className="max-w-sm"
          onSubmit={onSubmit((form) =>
            submit(
              () =>
                authClient.changePassword({
                  currentPassword: String(form.get("current")),
                  newPassword: String(form.get("new")),
                  revokeOtherSessions: true,
                }),
              () => {
                setChanges(changes + 1);
                toast.add({
                  title: t("Password changed. Your other devices were signed out."),
                  type: "success",
                });
              },
            ),
          )}
        >
          <FieldGroup key={changes}>
            <PasswordField id="current" label={t("Current password")} />
            <PasswordField id="new" label={t("New password")} isNew />
            <FieldError>{error}</FieldError>
            <SubmitButton pending={pending} className="self-start">
              {t("Change password")}
            </SubmitButton>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
