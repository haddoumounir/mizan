"use client";

import type { Decision, DecisionAction, DecisionStatus } from "@workspace/contracts";
import { Button } from "@workspace/ui/components/button";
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
import { t, tl } from "@workspace/ui/lib/language";
import { useRef, useState } from "react";
import { DecisionHistory } from "@/app/(app)/decisions/[id]/decision-history";
import { DecisionStages } from "@/app/(app)/decisions/[id]/decision-stages";

type History = Decision["history"];

export const example = {
  title: "Raise prices by 3%",
  recommendation:
    "Raise the average price by 3% in every store. It adds about €9,900 to gross profit a year if customers react as expected.",
  assumptions:
    "Suppliers keep their prices. Go back to the old price if units fall by more than 6.5%.",
};
/** In the language of the reader. People can then change it, so it is not translated again. */
const translated = () => ({
  title: tl(example.title),
  recommendation: tl(example.recommendation),
  assumptions: tl(example.assumptions),
});
const labels = {
  recommendation: "Recommendation",
  assumptions: "Risks and assumptions",
};

export const event = (id: number, action: DecisionAction, comment: string | null = null) => ({
  id,
  at: new Date().toISOString(),
  userName: t("You"),
  action,
  comment,
  content: null,
});

/** A decision from the first word to the answer, as in the app. Nothing of it is sent or saved. */
export function LiveDecision({
  step,
  onStepChange,
}: {
  step: number;
  onStepChange: (step: number) => void;
}) {
  const [text, setText] = useState(translated);
  const [status, setStatus] = useState<DecisionStatus>("draft");
  const [history, setHistory] = useState<History>(() => [event(1, "created")]);
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string>();

  const panel = useRef<HTMLDivElement>(null);
  /** The button that was pressed is gone in the next step, so the keyboard goes to the step itself. */
  const goTo = (next: number) => {
    onStepChange(next);
    panel.current?.focus({ preventScroll: true });
  };

  const record = (status: DecisionStatus, action: DecisionAction, comment?: string) => {
    setStatus(status);
    setHistory((history) => [...history, event(history.length + 1, action, comment)]);
    setError(undefined);
  };
  const send = () => {
    record("proposed", "proposed");
    goTo(1);
  };
  const answer = (approved: boolean) => {
    if (!approved && !comment.trim()) return setError(t("Say why you reject it"));
    record(
      approved ? "approved" : "rejected",
      approved ? "approved" : "rejected",
      comment.trim() || undefined,
    );
    setComment("");
    goTo(2);
  };
  const again = () => {
    setText(translated());
    setStatus("draft");
    setHistory([event(1, "created")]);
    goTo(0);
  };
  const canWrite = status === "draft" || status === "rejected";

  return (
    <div ref={panel} tabIndex={-1} className="flex flex-col gap-6 outline-none">
      <DecisionStages status={status} />
      {step === 0 && canWrite && (
        <form
          onSubmit={(submitted) => {
            submitted.preventDefault();
            send();
          }}
        >
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="landing-title">{t("Title")}</FieldLabel>
              <Input
                id="landing-title"
                required
                maxLength={150}
                value={text.title}
                onChange={({ target }) => setText({ ...text, title: target.value })}
              />
            </Field>
            {(["recommendation", "assumptions"] as const).map((key) => (
              <Field key={key}>
                <FieldLabel htmlFor={`landing-${key}`}>{tl(labels[key])}</FieldLabel>
                <Textarea
                  id={`landing-${key}`}
                  rows={3}
                  required={key === "recommendation"}
                  maxLength={1000}
                  value={text[key]}
                  onChange={({ target }) => setText({ ...text, [key]: target.value })}
                />
              </Field>
            ))}
            <Button type="submit" className="w-fit">
              {t("Send for approval")}
            </Button>
          </FieldGroup>
        </form>
      )}
      {(step === 1 || (step === 0 && !canWrite)) && (
        <>
          <RecordSection title={text.title}>
            <p className="text-sm break-words whitespace-pre-line">{text.recommendation}</p>
            {text.assumptions && (
              <p className="text-sm break-words whitespace-pre-line text-muted-foreground">
                {text.assumptions}
              </p>
            )}
          </RecordSection>
          {status === "proposed" ? (
            <FieldGroup>
              <Field data-invalid={error ? true : undefined}>
                <FieldLabel htmlFor="landing-comment">{t("Comment (needed to reject)")}</FieldLabel>
                <Textarea
                  id="landing-comment"
                  rows={2}
                  maxLength={1000}
                  aria-invalid={error ? true : undefined}
                  value={comment}
                  onChange={({ target }) => setComment(target.value)}
                />
                <FieldError>{error}</FieldError>
              </Field>
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => answer(true)}>{t("Approve")}</Button>
                <Button variant="outline" onClick={() => answer(false)}>
                  {t("Reject")}
                </Button>
              </div>
            </FieldGroup>
          ) : canWrite ? (
            <div className="flex flex-col items-start gap-3">
              <FieldDescription>{t("Nobody can answer before it is sent.")}</FieldDescription>
              <Button onClick={send}>{t("Send for approval")}</Button>
            </div>
          ) : (
            <FieldDescription>{t("It is approved, so nobody can change it.")}</FieldDescription>
          )}
        </>
      )}
      {step === 2 && (
        <>
          <DecisionHistory history={history} />
          {status === "approved" && (
            <Button variant="outline" className="w-fit" onClick={again}>
              {t("Start again")}
            </Button>
          )}
          {status === "rejected" && (
            <Button className="w-fit" onClick={() => goTo(0)}>
              {t("Change it")}
            </Button>
          )}
          {status === "draft" && (
            <Button className="w-fit" onClick={send}>
              {t("Send for approval")}
            </Button>
          )}
          {status === "proposed" && (
            <Button className="w-fit" onClick={() => goTo(1)}>
              {t("Answer it")}
            </Button>
          )}
        </>
      )}
    </div>
  );
}
