"use client";

import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field";
import { Input } from "@workspace/ui/components/input";
import { toast } from "@workspace/ui/components/toast";
import { t } from "@workspace/ui/lib/language";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "../lib/auth-client";
import { onSubmit } from "../lib/on-submit";
import { useSubmit } from "../lib/use-submit";
import { useTyped } from "../lib/use-typed";
import { AuthHeader } from "./auth-header";
import { CodeField } from "./code-field";
import { PasswordField } from "./password-field";
import { SubmitButton } from "./submit-button";

export function ResetPasswordForm() {
  const router = useRouter();
  const emailField = useTyped();
  const email = emailField.value;
  const [sent, setSent] = useState(false);
  const { pending, error, submit } = useSubmit();

  return (
    <div className="flex flex-col gap-6">
      <AuthHeader title={t("Reset your password")}>
        {sent
          ? t("If {email} has an account, a 6-digit code is on its way.", { email })
          : t("Enter your email below and we will send you a code")}
      </AuthHeader>
      {sent ? (
        <form
          onSubmit={onSubmit((form) =>
            submit(
              () =>
                authClient.emailOtp.resetPassword({
                  email,
                  otp: String(form.get("code")),
                  password: String(form.get("password")),
                }),
              () => {
                toast.add({ title: t("Password changed. Sign in with it."), type: "success" });
                router.push("/sign-in");
              },
            ),
          )}
        >
          <FieldGroup>
            <CodeField label={t("Code")} />
            <PasswordField id="password" label={t("New password")} isNew />
            <FieldError>{error}</FieldError>
            <SubmitButton pending={pending}>{t("Change password")}</SubmitButton>
          </FieldGroup>
        </form>
      ) : (
        <form
          onSubmit={onSubmit(() =>
            submit(
              () => authClient.emailOtp.requestPasswordReset({ email }),
              () => setSent(true),
            ),
          )}
        >
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="email">{t("Email")}</FieldLabel>
              <Input
                id="email"
                type="email"
                placeholder="name@company.com"
                autoComplete="username"
                required
                {...emailField}
              />
            </Field>
            <FieldError>{error}</FieldError>
            <SubmitButton pending={pending}>{t("Send code")}</SubmitButton>
          </FieldGroup>
        </form>
      )}
      <FieldDescription className="text-center">
        <Link href="/sign-in">{t("Back to sign in")}</Link>
      </FieldDescription>
    </div>
  );
}
