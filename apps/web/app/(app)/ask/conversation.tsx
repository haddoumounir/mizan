"use client";

import { SubmitButton } from "@workspace/app/components/submit-button";
import { api } from "@workspace/app/lib/api";
import { onSubmit } from "@workspace/app/lib/on-submit";
import { useSubmit } from "@workspace/app/lib/use-submit";
import { type QueryRun, Question, type Questions } from "@workspace/contracts";
import { Alert, AlertDescription, AlertTitle } from "@workspace/ui/components/alert";
import { Bubble, BubbleContent } from "@workspace/ui/components/bubble";
import { Button, buttonVariants } from "@workspace/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { FieldError } from "@workspace/ui/components/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupText,
  InputGroupTextarea,
} from "@workspace/ui/components/input-group";
import { Message, MessageContent, MessageHeader } from "@workspace/ui/components/message";
import { ShimmeringText } from "@workspace/ui/components/shimmering-text";
import { formatDate } from "@workspace/ui/lib/dashboardblocks/format";
import { t, tl } from "@workspace/ui/lib/language";
import Link from "next/link";
import { useState } from "react";
import { AnswerText, SourceButton, SourceSheet } from "./sources";

const examples = [
  "How much gross profit did we make in the last 12 months?",
  "Why did gross profit change?",
  "Which products lost the most profit since last year?",
  "Which country has the best margin?",
  "How did revenue change month by month?",
  "Did we give more discounts than the year before?",
];

export function Conversation({ canAsk, left, questions }: Questions) {
  const [text, setText] = useState("");
  const [asking, setAsking] = useState<string>();
  const [open, setOpen] = useState<QueryRun>();
  const { pending, error, submit } = useSubmit();
  const ready = canAsk && left > 0 && !pending;

  function ask(question: string) {
    setAsking(question);
    submit(
      () => api("POST", "/questions", { body: { text: question }, answer: Question }),
      () => setText(""),
    );
  }

  return (
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_20rem]">
      <Card className="min-w-0">
        <CardContent className="flex flex-col gap-8">
          {canAsk ? (
            <form className="flex flex-col gap-2" onSubmit={onSubmit(() => ask(text))}>
              <InputGroup>
                <InputGroupTextarea
                  aria-label={t("Your question")}
                  placeholder={t("Which stores earn less than a year ago?")}
                  required
                  minLength={3}
                  maxLength={500}
                  rows={2}
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                  // Like every chat: Enter sends, Shift and Enter start a new line.
                  onKeyDown={(event) => {
                    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) {
                      return;
                    }
                    event.preventDefault();
                    if (ready) event.currentTarget.form?.requestSubmit();
                  }}
                />
                <InputGroupAddon align="block-end">
                  <InputGroupText>
                    {left === 1
                      ? t("1 question left today")
                      : t("{left} questions left today", { left })}
                  </InputGroupText>
                  <SubmitButton size="sm" className="ms-auto" pending={pending} disabled={!ready}>
                    {t("Ask")}
                  </SubmitButton>
                </InputGroupAddon>
              </InputGroup>
              <FieldError>{error}</FieldError>
            </form>
          ) : (
            <Alert>
              <AlertTitle>{t("Questions are turned off")}</AlertTitle>
              <AlertDescription>
                {t(
                  "This Mizan has no AI model, or your company has no sales. In Explore you can look up the same numbers with menus.",
                )}
              </AlertDescription>
            </Alert>
          )}
          <div role="log" aria-label={t("Questions and answers")} className="flex flex-col gap-8">
            {pending && asking && (
              <Exchange text={asking}>
                <ShimmeringText text={t("Looking at your sales…")} />
              </Exchange>
            )}
            {questions.map((question) => (
              <Answered key={question.id} question={question} onOpen={setOpen} />
            ))}
            {!questions.length && !pending && (
              <p className="text-sm text-muted-foreground">
                {t("Nobody has asked anything yet. Start with one of the examples.")}
              </p>
            )}
          </div>
        </CardContent>
      </Card>
      <div className="flex flex-col gap-4">
        {canAsk && (
          <Card>
            <CardHeader>
              <CardTitle>
                <h2>{t("Try one of these")}</h2>
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-start gap-1">
              {examples.map((example) => (
                <Button
                  key={tl(example)}
                  variant="ghost"
                  size="sm"
                  className="-ms-2 h-auto justify-start py-1.5 text-start whitespace-normal"
                  disabled={!ready}
                  onClick={() => ask(tl(example))}
                >
                  {tl(example)}
                </Button>
              ))}
            </CardContent>
          </Card>
        )}
        <Card>
          <CardHeader>
            <CardTitle>
              <h2>{t("How it stays honest")}</h2>
            </CardTitle>
            <CardDescription>
              {t(
                "The AI cannot see your sales or write database queries. It fills in the same form as Explore. An answer with a number that no query gave is thrown away.",
              )}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/explore" className={buttonVariants({ variant: "outline", size: "sm" })}>
              {t("Open Explore")}
            </Link>
          </CardContent>
        </Card>
      </div>
      <SourceSheet source={open} onClose={() => setOpen(undefined)} />
    </div>
  );
}

function Exchange({
  text,
  who,
  children,
}: {
  text: string;
  who?: string;
  children: React.ReactNode;
}) {
  return (
    <article className="flex flex-col gap-3">
      <Message align="end">
        <MessageContent>
          {who && <MessageHeader>{who}</MessageHeader>}
          <Bubble variant="muted">
            <BubbleContent>{text}</BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
      <Message>
        <MessageContent>{children}</MessageContent>
      </Message>
    </article>
  );
}

function Answered({
  question: { at, userName, text, status, answer, sources },
  onOpen,
}: {
  question: Question;
  onOpen: (source: QueryRun) => void;
}) {
  return (
    <Exchange text={text} who={`${userName}, ${formatDate(at, "day-time")} UTC`}>
      {status === "answered" ? (
        <AnswerText text={answer ?? ""} sources={sources} onOpen={onOpen} />
      ) : (
        <p className="text-muted-foreground">{answer ?? t("Still waiting for an answer.")}</p>
      )}
      {sources.length > 0 && (
        <ul aria-label={t("Sources")} className="flex flex-wrap gap-2">
          {sources.map((source) => (
            <li key={source.id}>
              <SourceButton source={source} onOpen={onOpen} />
            </li>
          ))}
        </ul>
      )}
    </Exchange>
  );
}
