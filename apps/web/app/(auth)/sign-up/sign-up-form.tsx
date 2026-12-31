"use client";

import { AuthHeader } from "@workspace/app/components/auth-header";
import { PasswordField } from "@workspace/app/components/password-field";
import { SubmitButton } from "@workspace/app/components/submit-button";
import { VerifyEmailForm } from "@workspace/app/components/verify-email-form";
import { authClient } from "@workspace/app/lib/auth-client";
import { onSubmit } from "@workspace/app/lib/on-submit";
import { useSubmit } from "@workspace/app/lib/use-submit";
import { useTyped } from "@workspace/app/lib/use-typed";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field";
import { Input } from "@workspace/ui/components/input";
import { t, tr } from "@workspace/ui/lib/language";
import Link from "next/link";
import { useState } from "react";

export function SignUpForm({ goTo }: { goTo: string }) {
  const nameField = useTyped();
  const emailField = useTyped();
  const name = nameField.value;
  const email = emailField.value;
  const [created, setCreated] = useState(false);
  const { pending, error, submit } = useSubmit();

  return (
    <div className="flex flex-col gap-6">
      <AuthHeader title={created ? t("Confirm your email") : t("Create your account")}>
        {created
          ? t("We sent a 6-digit code to {email}.", { email })
          : t("Enter your details below to get started")}
      </AuthHeader>
      {created ? (
        <VerifyEmailForm email={email} goTo={goTo} />
      ) : (
        <form
          onSubmit={onSubmit((form) =>
            submit(
              () =>
                authClient.signUp.email({ name, email, password: String(form.get("password")) }),
              () => setCreated(true),
            ),
          )}
        >
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="name">{t("Name")}</FieldLabel>
              <Input id="name" autoComplete="name" required {...nameField} />
            </Field>
            <Field>
              <FieldLabel htmlFor="email">{t("Work email")}</FieldLabel>
              <Input
                id="email"
                type="email"
                placeholder="name@company.com"
                autoComplete="username"
                required
                {...emailField}
              />
            </Field>
            <PasswordField id="password" label={t("Password")} isNew />
            <FieldError>{error}</FieldError>
            <SubmitButton pending={pending}>{t("Create account")}</SubmitButton>
            <FieldDescription className="text-center">
              {tr("Already have an account? <link>Sign in</link>", {
                link: (text) => (
                  <Link href={goTo === "/overview" ? "/sign-in" : `/sign-in?next=${goTo}`}>
                    {text}
                  </Link>
                ),
              })}
            </FieldDescription>
          </FieldGroup>
        </form>
      )}
    </div>
  );
}
