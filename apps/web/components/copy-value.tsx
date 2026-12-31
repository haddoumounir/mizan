"use client";

import { Button } from "@workspace/ui/components/button";
import { Field, FieldLabel } from "@workspace/ui/components/field";
import { Input } from "@workspace/ui/components/input";
import { toast } from "@workspace/ui/components/toast";
import { t } from "@workspace/ui/lib/language";
import { useId } from "react";

/** A value to paste into another system. */
export function CopyValue({ label, value }: { label: string; value: string }) {
  const id = useId();
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div className="flex gap-2">
        <Input id={id} readOnly dir="ltr" value={value} className="font-mono" />
        <Button
          variant="outline"
          aria-label={t("Copy {label}", { label })}
          onClick={async () => {
            await navigator.clipboard.writeText(value);
            toast.add({ title: t("Copied"), type: "success" });
          }}
        >
          {t("Copy")}
        </Button>
      </div>
    </Field>
  );
}
