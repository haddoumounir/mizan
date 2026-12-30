"use client";

import { Alert, AlertDescription } from "@workspace/ui/components/alert";
import { Button } from "@workspace/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field";
import { Input } from "@workspace/ui/components/input";
import Link from "next/link";
import { useRef, useState } from "react";
import { CodeField } from "@/components/code-field";
import { SubmitButton } from "@/components/submit-button";
import { VerifyEmailForm } from "@/components/verify-email-form";
import { authClient } from "@/lib/auth-client";
import { onSubmit } from "@/lib/on-submit";
import { useSubmit } from "@/lib/use-submit";

type Step = "start" | "email-code" | "verify-email" | "two-factor" | "backup-code";

const titles: Record<Step, string> = {
  start: "Sign in",
  "email-code": "Check your email",
  "verify-email": "Confirm your email",
  "two-factor": "Two-factor code",
  "backup-code": "Backup code",
};

export function SignInForm({ goTo, problem }: { goTo: string; problem?: string }) {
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

  /** These buttons need the email only, so the form's own checks do not run. */
  const withEmail = (action: () => void) => () => {
    if (emailInput.current?.reportValidity()) action();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{titles[step]}</CardTitle>
        {step === "email-code" && (
          <CardDescription>
            If {email} has an account, a 6-digit code is on its way. Accounts with two-factor sign
            in with their password instead.
          </CardDescription>
        )}
        {step === "two-factor" && (
          <CardDescription>Enter the code from your authenticator app.</CardDescription>
        )}
        {step === "backup-code" && <CardDescription>Each backup code works once.</CardDescription>}
      </CardHeader>
      <CardContent>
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
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </Field>
              <Field>
                <div className="flex justify-between">
                  <FieldLabel htmlFor="password">Password</FieldLabel>
                  <Link
                    href="/reset-password"
                    className="text-sm text-muted-foreground underline-offset-4 hover:underline"
                  >
                    Forgot it?
                  </Link>
                </div>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                />
              </Field>
              <FieldError>{error}</FieldError>
              <Field>
                <SubmitButton pending={pending}>Sign in</SubmitButton>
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
              </Field>
              <FieldDescription>
                New to Mizan?{" "}
                <Link href={goTo === "/overview" ? "/sign-up" : `/sign-up?next=${goTo}`}>
                  Create an account
                </Link>
              </FieldDescription>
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
      </CardContent>
    </Card>
  );
}
