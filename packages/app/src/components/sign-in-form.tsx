"use client";

import { Alert, AlertDescription } from "@workspace/ui/components/alert";
import { Button } from "@workspace/ui/components/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
} from "@workspace/ui/components/field";
import { Input } from "@workspace/ui/components/input";
import { t, tl, tr } from "@workspace/ui/lib/language";
import Link from "next/link";
import { useState } from "react";
import { authClient } from "../lib/auth-client";
import { onSubmit } from "../lib/on-submit";
import { useSubmit } from "../lib/use-submit";
import { useTyped } from "../lib/use-typed";
import { AuthHeader } from "./auth-header";
import { CodeField } from "./code-field";
import { PasswordField } from "./password-field";
import { SubmitButton } from "./submit-button";
import { VerifyEmailForm } from "./verify-email-form";

type Step = "start" | "email-code" | "verify-email" | "two-factor" | "backup-code";

const titles: Record<Step, string> = {
  start: "Sign in to your account",
  "email-code": "Check your email",
  "verify-email": "Confirm your email",
  "two-factor": "Two-factor code",
  "backup-code": "Backup code",
};

export function SignInForm({
  goTo,
  problem,
  signUpHref,
}: {
  goTo: string;
  problem?: string;
  /** Where people can register. Without it, there is no work sign-in either. */
  signUpHref?: string;
}) {
  const [step, setStep] = useState<Step>("start");
  const emailField = useTyped();
  const email = emailField.value;
  const { pending, error, setError, submit, leave } = useSubmit();
  const enter = () => leave(goTo);
  const show = (next: Step) => {
    setError(undefined);
    setStep(next);
  };

  function signInWithPassword(form: FormData) {
    submit(async () => {
      const result = await authClient.signIn.email({
        email,
        password: String(form.get("password")),
      });
      // The API has just emailed a new code.
      if (result.error?.code === "EMAIL_NOT_VERIFIED") {
        show("verify-email");
        return {};
      }
      if (result.data) {
        if ("twoFactorRedirect" in result.data) show("two-factor");
        else enter();
      }
      return result;
    });
  }

  const descriptions: Partial<Record<Step, string>> = {
    start: t("Enter your email below to sign in"),
    "email-code": t(
      "If {email} has an account, a 6-digit code is on its way. Accounts with two-factor sign in with their password instead.",
      { email },
    ),
    "verify-email": t("We sent a 6-digit code to {email}.", { email }),
    "two-factor": t("Enter the code from your authenticator app."),
    "backup-code": t("Each backup code works once."),
  };

  /** These buttons need the email only, so the form's own checks do not run. */
  const withEmail = (action: () => void) => () => {
    if (emailField.ref.current?.reportValidity()) action();
  };

  return (
    <div className="flex flex-col gap-6">
      <AuthHeader title={tl(titles[step])}>{descriptions[step]}</AuthHeader>
      {step === "start" && (
        <form onSubmit={onSubmit(signInWithPassword)}>
          <FieldGroup>
            {problem && (
              <Alert variant="destructive">
                <AlertDescription>{problem}</AlertDescription>
              </Alert>
            )}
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
            <PasswordField
              id="password"
              label={t("Password")}
              hint={
                <Link href="/reset-password" className="text-sm underline-offset-4 hover:underline">
                  {t("Forgot your password?")}
                </Link>
              }
            />
            <FieldError>{error}</FieldError>
            <Field>
              <SubmitButton pending={pending}>{t("Sign in")}</SubmitButton>
            </Field>
            <FieldSeparator>{t("Or continue with")}</FieldSeparator>
            <Field>
              <Button
                variant="outline"
                disabled={pending}
                onClick={withEmail(() =>
                  submit(
                    () => authClient.emailOtp.sendVerificationOtp({ email, type: "sign-in" }),
                    () => show("email-code"),
                  ),
                )}
              >
                {t("Email me a code")}
              </Button>
              {signUpHref && (
                <>
                  <Button
                    variant="outline"
                    disabled={pending}
                    onClick={withEmail(() =>
                      submit(async () => {
                        const result = await authClient.signIn.sso({
                          email,
                          callbackURL: goTo,
                          errorCallbackURL: "/sign-in",
                        });
                        return result.error?.status === 404
                          ? { error: { message: t("Your company has not set up work sign-in.") } }
                          : result;
                      }),
                    )}
                  >
                    {t("Use my work account")}
                  </Button>
                  <FieldDescription className="text-center">
                    {tr("Don't have an account? <link>Sign up</link>", {
                      link: (text) => <Link href={signUpHref}>{text}</Link>,
                    })}
                  </FieldDescription>
                </>
              )}
            </Field>
          </FieldGroup>
        </form>
      )}

      {step === "verify-email" && <VerifyEmailForm email={email} goTo={goTo} />}

      {step === "email-code" && (
        <form
          onSubmit={onSubmit((form) =>
            submit(
              () => authClient.signIn.emailOtp({ email, otp: String(form.get("code")) }),
              enter,
            ),
          )}
        >
          <FieldGroup>
            <CodeField label={t("Code")} />
            <FieldError>{error}</FieldError>
            <SubmitButton pending={pending}>{t("Sign in")}</SubmitButton>
            <Button variant="link" onClick={() => show("start")}>
              {t("Back")}
            </Button>
          </FieldGroup>
        </form>
      )}

      {step === "two-factor" && (
        <form
          onSubmit={onSubmit((form) =>
            submit(
              () => authClient.twoFactor.verifyTotp({ code: String(form.get("code")) }),
              enter,
            ),
          )}
        >
          <FieldGroup>
            <CodeField label={t("Code")} />
            <FieldError>{error}</FieldError>
            <SubmitButton pending={pending}>{t("Continue")}</SubmitButton>
            <Button variant="link" onClick={() => show("backup-code")}>
              {t("Use a backup code")}
            </Button>
          </FieldGroup>
        </form>
      )}

      {step === "backup-code" && (
        <form
          onSubmit={onSubmit((form) =>
            submit(
              () =>
                authClient.twoFactor.verifyBackupCode({ code: String(form.get("code")).trim() }),
              enter,
            ),
          )}
        >
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="code">{t("Backup code")}</FieldLabel>
              <Input id="code" name="code" autoComplete="off" required autoFocus />
            </Field>
            <FieldError>{error}</FieldError>
            <SubmitButton pending={pending}>{t("Continue")}</SubmitButton>
            <Button variant="link" onClick={() => show("two-factor")}>
              {t("Use my authenticator app")}
            </Button>
          </FieldGroup>
        </form>
      )}
    </div>
  );
}
