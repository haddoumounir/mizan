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
import Link from "next/link";
import { useRef, useState } from "react";
import { authClient } from "../lib/auth-client";
import { onSubmit } from "../lib/on-submit";
import { useSubmit } from "../lib/use-submit";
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
  const [email, setEmail] = useState("");
  const emailInput = useRef<HTMLInputElement>(null);
  const { pending, error, setError, submit } = useSubmit();
  const enter = () => window.location.assign(goTo);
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
    start: "Enter your email below to sign in",
    "email-code": `If ${email} has an account, a 6-digit code is on its way. Accounts with two-factor sign in with their password instead.`,
    "verify-email": `We sent a 6-digit code to ${email}.`,
    "two-factor": "Enter the code from your authenticator app.",
    "backup-code": "Each backup code works once.",
  };

  /** These buttons need the email only, so the form's own checks do not run. */
  const withEmail = (action: () => void) => () => {
    if (emailInput.current?.reportValidity()) action();
  };

  return (
    <div className="flex flex-col gap-6">
      <AuthHeader title={titles[step]}>{descriptions[step]}</AuthHeader>
      {step === "start" && (
        <form onSubmit={onSubmit(signInWithPassword)}>
          <FieldGroup>
            {problem && (
              <Alert variant="destructive">
                <AlertDescription>{problem}</AlertDescription>
              </Alert>
            )}
            <Field>
              <FieldLabel htmlFor="email">Email</FieldLabel>
              <Input
                ref={emailInput}
                id="email"
                type="email"
                placeholder="name@company.com"
                autoComplete="username"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </Field>
            <PasswordField
              id="password"
              label="Password"
              hint={
                <Link href="/reset-password" className="text-sm underline-offset-4 hover:underline">
                  Forgot your password?
                </Link>
              }
            />
            <FieldError>{error}</FieldError>
            <Field>
              <SubmitButton pending={pending}>Sign in</SubmitButton>
            </Field>
            <FieldSeparator>Or continue with</FieldSeparator>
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
                Email me a code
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
                          ? { error: { message: "Your company has not set up work sign-in." } }
                          : result;
                      }),
                    )}
                  >
                    Use my work account
                  </Button>
                  <FieldDescription className="text-center">
                    Don&apos;t have an account? <Link href={signUpHref}>Sign up</Link>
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
            <CodeField label="Code" />
            <FieldError>{error}</FieldError>
            <SubmitButton pending={pending}>Sign in</SubmitButton>
            <Button variant="link" onClick={() => show("start")}>
              Back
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
            <CodeField label="Code" />
            <FieldError>{error}</FieldError>
            <SubmitButton pending={pending}>Continue</SubmitButton>
            <Button variant="link" onClick={() => show("backup-code")}>
              Use a backup code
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
              <FieldLabel htmlFor="code">Backup code</FieldLabel>
              <Input id="code" name="code" autoComplete="off" required autoFocus />
            </Field>
            <FieldError>{error}</FieldError>
            <SubmitButton pending={pending}>Continue</SubmitButton>
            <Button variant="link" onClick={() => show("two-factor")}>
              Use my authenticator app
            </Button>
          </FieldGroup>
        </form>
      )}
    </div>
  );
}
