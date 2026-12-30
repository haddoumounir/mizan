"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@workspace/ui/components/field";
import { Input } from "@workspace/ui/components/input";
import { toast } from "@workspace/ui/components/toast";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CodeField } from "@/components/code-field";
import { SubmitButton } from "@/components/submit-button";
import { authClient } from "@/lib/auth-client";
import { onSubmit } from "@/lib/on-submit";
import { useSubmit } from "@/lib/use-submit";

export function ResetPasswordForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const { pending, error, submit } = useSubmit();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Reset your password</CardTitle>
        <CardDescription>
          {sent
            ? `If ${email} has an account, a 6-digit code is on its way.`
            : "We'll email you a code to choose a new one."}
        </CardDescription>
      </CardHeader>
      <CardContent>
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
                  toast.add({ title: "Password changed. Sign in with it.", type: "success" });
                  router.push("/sign-in");
                },
              ),
            )}
          >
            <FieldGroup>
              <CodeField label="Code" />
              <Field>
                <FieldLabel htmlFor="password">New password</FieldLabel>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  minLength={10}
                  required
                />
              </Field>
              <FieldError>{error}</FieldError>
              <SubmitButton pending={pending}>Change password</SubmitButton>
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
                <FieldLabel htmlFor="email">Email</FieldLabel>
                <Input
                  id="email"
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </Field>
              <FieldError>{error}</FieldError>
              <SubmitButton pending={pending}>Send code</SubmitButton>
            </FieldGroup>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
