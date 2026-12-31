"use client";

import { Cancel01Icon, Tick02Icon, ViewIcon, ViewOffSlashIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { passwordRules } from "@workspace/contracts";
import { Field, FieldLabel } from "@workspace/ui/components/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@workspace/ui/components/input-group";
import { t, tl } from "@workspace/ui/lib/language";
import { cn } from "@workspace/ui/lib/utils";
import { useState } from "react";
import { useTyped } from "../lib/use-typed";

const strengths = [
  { text: "Enter a password", color: "bg-border" },
  { text: "Weak password", color: "bg-red-500" },
  { text: "Weak password", color: "bg-orange-500" },
  { text: "Medium password", color: "bg-amber-500" },
  { text: "Strong password", color: "bg-emerald-500" },
];

/** Lets the browser refuse a password that breaks a rule. */
const allRules = `${passwordRules.map((rule) => `(?=.*${rule.pattern.source})`).join("")}.*`;

type Props = {
  id: string;
  label: string;
  /** Shows how strong the password is, and what it still needs. */
  isNew?: boolean;
  /** Shown at the end of the label's line. */
  hint?: React.ReactNode;
};

export function PasswordField({ id, label, isNew = false, hint }: Props) {
  const field = useTyped();
  const password = field.value;
  const [visible, setVisible] = useState(false);

  return (
    <Field>
      <div className="flex items-center justify-between">
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        {hint}
      </div>
      <InputGroup>
        <InputGroupInput
          id={id}
          name={id}
          type={visible ? "text" : "password"}
          autoComplete={isNew ? "new-password" : "current-password"}
          pattern={isNew ? allRules : undefined}
          title={isNew ? t("Meet every requirement in the list") : undefined}
          aria-describedby={isNew ? `${id}-strength` : undefined}
          required
          {...field}
        />
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            size="icon-xs"
            aria-label={t("Show password")}
            aria-pressed={visible}
            aria-controls={id}
            onClick={() => setVisible(!visible)}
          >
            <HugeiconsIcon icon={visible ? ViewOffSlashIcon : ViewIcon} aria-hidden />
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
      {isNew && <PasswordStrength id={`${id}-strength`} password={password} />}
    </Field>
  );
}

function PasswordStrength({ id, password }: { id: string; password: string }) {
  const rules = passwordRules.map(({ pattern, text }) => ({ text, met: pattern.test(password) }));
  const score = rules.filter((rule) => rule.met).length;
  const strength = strengths[score] ?? strengths[0];

  return (
    <div className="flex flex-col gap-2">
      <div
        className="h-1 w-full overflow-hidden rounded-full bg-border"
        role="progressbar"
        aria-label={t("Password strength")}
        aria-valuenow={score}
        aria-valuemin={0}
        aria-valuemax={rules.length}
        aria-valuetext={tl(strength?.text ?? "")}
      >
        <div
          className={cn("h-full transition-all duration-500 ease-out", strength?.color)}
          style={{ width: `${(score / rules.length) * 100}%` }}
        />
      </div>
      <p id={id} className="text-sm font-medium">
        {t("{text}. Must contain:", { text: tl(strength?.text ?? "") })}
      </p>
      <ul className="flex flex-col gap-1.5" aria-label={t("Password requirements")}>
        {rules.map(({ text, met }) => (
          <li key={text} className="flex items-center gap-2">
            <HugeiconsIcon
              icon={met ? Tick02Icon : Cancel01Icon}
              size={16}
              className={met ? "text-emerald-500" : "text-muted-foreground/80"}
              aria-hidden
            />
            <span
              className={cn(
                "text-xs",
                met ? "text-emerald-600 dark:text-emerald-500" : "text-muted-foreground",
              )}
            >
              {tl(text)}
              <span className="sr-only">
                {met ? t(" - Requirement met") : t(" - Requirement not met")}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
