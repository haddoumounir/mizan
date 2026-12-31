"use client";

import { SubmitButton } from "@workspace/app/components/submit-button";
import { api } from "@workspace/app/lib/api";
import { useSubmit } from "@workspace/app/lib/use-submit";
import { FieldError } from "@workspace/ui/components/field";
import { t } from "@workspace/ui/lib/language";
import { useRouter } from "next/navigation";
import type { ComponentProps } from "react";
import { z } from "zod";

/** Starts a decision from a saved scenario, and opens it. */
export function WriteDecisionButton({
  scenarioId,
  variant,
}: { scenarioId: string } & Pick<ComponentProps<typeof SubmitButton>, "variant">) {
  const router = useRouter();
  const { pending, error, submit } = useSubmit();
  return (
    <>
      <SubmitButton
        type="button"
        size="sm"
        variant={variant}
        pending={pending}
        onClick={() =>
          submit(
            () =>
              api("POST", "/decisions", {
                body: { scenarioId },
                answer: z.object({ id: z.uuid() }),
              }),
            ({ data }) => data && router.push(`/decisions/${data.id}`),
          )
        }
      >
        {t("Write decision")}
      </SubmitButton>
      <FieldError>{error}</FieldError>
    </>
  );
}
