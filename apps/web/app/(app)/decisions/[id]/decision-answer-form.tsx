"use client";

import { SubmitButton } from "@workspace/app/components/submit-button";
import { api } from "@workspace/app/lib/api";
import { onSubmit } from "@workspace/app/lib/on-submit";
import { useSubmit } from "@workspace/app/lib/use-submit";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@workspace/ui/components/field";
import { Textarea } from "@workspace/ui/components/textarea";
import { t } from "@workspace/ui/lib/language";

export function DecisionAnswerForm({ id, version }: { id: string; version: number }) {
  const { pending, error, submit } = useSubmit();
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("Do you approve this?")}</CardTitle>
        <CardDescription>
          {t(
            "Your name and answer go into the history. An approved decision can no longer change.",
          )}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          onSubmit={onSubmit((form) =>
            submit(() =>
              api("POST", `/decisions/${id}/answer`, {
                body: {
                  version,
                  approved: form.get("answer") === "approve",
                  comment: form.get("comment"),
                },
              }),
            ),
          )}
        >
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="comment">{t("Comment (needed to reject)")}</FieldLabel>
              <Textarea id="comment" name="comment" rows={2} maxLength={1000} />
            </Field>
            <FieldError>{error}</FieldError>
            <div className="flex flex-wrap gap-2">
              <SubmitButton name="answer" value="approve" pending={pending}>
                {t("Approve")}
              </SubmitButton>
              <SubmitButton name="answer" value="reject" variant="outline" pending={pending}>
                {t("Reject")}
              </SubmitButton>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
