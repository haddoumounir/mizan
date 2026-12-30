"use client";

import { AiMagicIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { SubmitButton } from "@workspace/app/components/submit-button";
import { api } from "@workspace/app/lib/api";
import { onSubmit } from "@workspace/app/lib/on-submit";
import { useSubmit } from "@workspace/app/lib/use-submit";
import { type Decision, DecisionText } from "@workspace/contracts";
import { RecordSection } from "@workspace/ui/components/dashboardblocks/record-detail";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field";
import { Input } from "@workspace/ui/components/input";
import { Textarea } from "@workspace/ui/components/textarea";
import { toast } from "@workspace/ui/components/toast";
import { useState } from "react";

const fields = {
  recommendation: {
    label: "Recommendation",
    description: "What to do, why, and what would show that it is going wrong.",
  },
  assumptions: {
    label: "Risks and assumptions",
    description: "What has to be true for this to work, and what the numbers leave out.",
  },
};

export function DecisionEditor({ decision }: { decision: Decision }) {
  const { id, version, canDraft } = decision;
  const saved: DecisionText = {
    title: decision.title,
    recommendation: decision.recommendation,
    assumptions: decision.assumptions,
  };
  const [text, setText] = useState(saved);
  const writing = useSubmit();
  const saving = useSubmit();
  const proposing = useSubmit();
  const pending = writing.pending || saving.pending || proposing.pending;
  const unsaved = JSON.stringify(text) !== JSON.stringify(saved);
  const ready = !unsaved && Boolean(text.recommendation) && decision.status === "draft";

  return (
    <RecordSection
      title="Write the decision"
      description={
        canDraft
          ? "Start from an AI draft or write it yourself. The AI only sees the numbers on this page."
          : undefined
      }
      action={
        canDraft && (
          <SubmitButton
            type="button"
            size="sm"
            variant="outline"
            pending={writing.pending}
            disabled={pending}
            onClick={() =>
              writing.submit(
                () => api("POST", `/decisions/${id}/draft`, { answer: DecisionText }),
                ({ data }) => data && setText(data),
              )
            }
          >
            {!writing.pending && (
              <HugeiconsIcon icon={AiMagicIcon} aria-hidden data-icon="inline-start" />
            )}
            {writing.pending ? "Writing…" : "Draft with AI"}
          </SubmitButton>
        )
      }
    >
      <form
        onSubmit={onSubmit(() =>
          saving.submit(
            () => api("POST", `/decisions/${id}/text`, { body: { ...text, version } }),
            () => toast.add({ title: "Decision saved", type: "success" }),
          ),
        )}
      >
        <FieldGroup>
          <FieldError>{writing.error}</FieldError>
          <Field>
            <FieldLabel htmlFor="title">Title</FieldLabel>
            <Input
              id="title"
              required
              maxLength={150}
              value={text.title}
              onChange={(event) => setText({ ...text, title: event.target.value })}
            />
          </Field>
          {(["recommendation", "assumptions"] as const).map((key) => (
            <Field key={key}>
              <FieldLabel htmlFor={key}>{fields[key].label}</FieldLabel>
              <Textarea
                id={key}
                rows={5}
                maxLength={5000}
                aria-describedby={`${key}-description`}
                value={text[key]}
                onChange={(event) => setText({ ...text, [key]: event.target.value })}
              />
              <FieldDescription id={`${key}-description`}>
                {fields[key].description}
              </FieldDescription>
            </Field>
          ))}
          {!ready && (
            <FieldDescription>
              Write a recommendation and save it, then send it for approval.
            </FieldDescription>
          )}
          <FieldError>{saving.error ?? proposing.error}</FieldError>
          <div className="flex flex-wrap gap-2">
            <SubmitButton
              variant={ready ? "outline" : "default"}
              pending={saving.pending}
              disabled={pending || !unsaved}
            >
              Save
            </SubmitButton>
            <SubmitButton
              type="button"
              variant={ready ? "default" : "outline"}
              pending={proposing.pending}
              disabled={pending || !ready}
              onClick={() =>
                proposing.submit(() =>
                  api("POST", `/decisions/${id}/proposal`, { body: { version } }),
                )
              }
            >
              Send for approval
            </SubmitButton>
          </div>
        </FieldGroup>
      </form>
    </RecordSection>
  );
}
