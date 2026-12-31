"use client";

import { SubmitButton } from "@workspace/app/components/submit-button";
import { api } from "@workspace/app/lib/api";
import { useSubmit } from "@workspace/app/lib/use-submit";
import { FieldError } from "@workspace/ui/components/field";
import { t } from "@workspace/ui/lib/language";

export function DemoButton() {
  const { pending, error, submit } = useSubmit();
  return (
    <>
      <SubmitButton
        type="button"
        variant="outline"
        pending={pending}
        onClick={() => submit(() => api("POST", "/demo-sales"))}
      >
        {t("Add demo data")}
      </SubmitButton>
      <FieldError>{error}</FieldError>
    </>
  );
}
