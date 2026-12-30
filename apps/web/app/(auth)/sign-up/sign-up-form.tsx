"use client";

import { AuthHeader } from "@workspace/app/components/auth-header";
import { PasswordField } from "@workspace/app/components/password-field";
import { SubmitButton } from "@workspace/app/components/submit-button";
import { VerifyEmailForm } from "@workspace/app/components/verify-email-form";
import { authClient } from "@workspace/app/lib/auth-client";
import { onSubmit } from "@workspace/app/lib/on-submit";
import { useSubmit } from "@workspace/app/lib/use-submit";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field";
import { Input } from "@workspace/ui/components/input";
import Link from "next/link";
import { useState } from "react";

export function SignUpForm({ goTo }: { goTo: string }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [created, setCreated] = useState(false);
  const { pending, error, submit } = useSubmit();

  return (
    <div className="flex flex-col gap-6">
      <AuthHeader title={created ? "Confirm your email" : "Create your account"}>
        {created
          ? `We sent a 6-digit code to ${email}.`
          : "Enter your details below to get started"}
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
              <FieldLabel htmlFor="name">Name</FieldLabel>
              <Input
                id="name"
                autoComplete="name"
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="email">Work email</FieldLabel>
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
            <PasswordField id="password" label="Password" isNew />
            <FieldError>{error}</FieldError>
            <SubmitButton pending={pending}>Create account</SubmitButton>
            <FieldDescription className="text-center">
              Already have an account?{" "}
              <Link href={goTo === "/overview" ? "/sign-in" : `/sign-in?next=${goTo}`}>
                Sign in
              </Link>
            </FieldDescription>
          </FieldGroup>
        </form>
      )}
    </div>
  );
}
