"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/card";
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
import { SubmitButton } from "@/components/submit-button";
import { VerifyEmailForm } from "@/components/verify-email-form";
import { authClient } from "@/lib/auth-client";
import { onSubmit } from "@/lib/on-submit";
import { useSubmit } from "@/lib/use-submit";

export function SignUpForm({ goTo }: { goTo: string }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [created, setCreated] = useState(false);
  const { pending, error, submit } = useSubmit();

  return (
    <Card>
      <CardHeader>
        <CardTitle>{created ? "Confirm your email" : "Create an account"}</CardTitle>
      </CardHeader>
      <CardContent>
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
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="password">Password</FieldLabel>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  minLength={10}
                  required
                />
                <FieldDescription>
                  At least 10 characters. Passwords known to have leaked are refused.
                </FieldDescription>
              </Field>
              <FieldError>{error}</FieldError>
              <SubmitButton pending={pending}>Create account</SubmitButton>
              <FieldDescription>
                Already have an account?{" "}
                <Link href={goTo === "/overview" ? "/sign-in" : `/sign-in?next=${goTo}`}>
                  Sign in
                </Link>
              </FieldDescription>
            </FieldGroup>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
