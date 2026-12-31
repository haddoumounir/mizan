"use client";

import { SubmitButton } from "@workspace/app/components/submit-button";
import { authClient } from "@workspace/app/lib/auth-client";
import { onSubmit } from "@workspace/app/lib/on-submit";
import { useSubmit } from "@workspace/app/lib/use-submit";
import { Field, FieldError, FieldGroup, FieldLabel } from "@workspace/ui/components/field";
import { Input } from "@workspace/ui/components/input";
import { t } from "@workspace/ui/lib/language";
import { useRouter } from "next/navigation";

export function CreateCompanyForm() {
  const router = useRouter();
  const { pending, error, submit } = useSubmit();
  return (
    <form
      className="max-w-sm"
      onSubmit={onSubmit((form) =>
        submit(
          () =>
            authClient.organization.create({
              name: String(form.get("name")).trim(),
              // Must be unique, but is not shown anywhere.
              slug: crypto.randomUUID(),
            }),
          () => router.push("/overview"),
        ),
      )}
    >
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="name">{t("Company name")}</FieldLabel>
          <Input id="name" name="name" autoComplete="organization" required pattern=".*\S.*" />
        </Field>
        <FieldError>{error}</FieldError>
        <SubmitButton pending={pending} className="self-start">
          {t("Create company")}
        </SubmitButton>
      </FieldGroup>
    </form>
  );
}
