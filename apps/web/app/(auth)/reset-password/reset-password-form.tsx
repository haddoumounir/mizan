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
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthHeader } from "@/components/auth-header";
import { CodeField } from "@/components/code-field";
import { PasswordField } from "@/components/password-field";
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
    <div className="flex flex-col gap-6">
      <AuthHeader title="Reset your password">
        {sent
          ? `If ${email} has an account, a 6-digit code is on its way.`
          : "Enter your email below and we will send you a code"}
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
                toast.add({ title: "Password changed. Sign in with it.", type: "success" });
                router.push("/sign-in");
              },
            ),
          )}
        >
          <FieldGroup>
            <CodeField label="Code" />
            <PasswordField id="password" label="New password" isNew />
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
                placeholder="name@company.com"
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
      <FieldDescription className="text-center">
        <Link href="/sign-in">Back to sign in</Link>
      </FieldDescription>
    </div>
  );
}
