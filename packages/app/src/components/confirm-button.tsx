"use client";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@workspace/ui/components/alert-dialog";
import { Button } from "@workspace/ui/components/button";
import { FieldError } from "@workspace/ui/components/field";
import { t } from "@workspace/ui/lib/language";
import { useState } from "react";
import { useSubmit } from "../lib/use-submit";
import { SubmitButton } from "./submit-button";

/** A button for something hard to undo: explains it, then asks again. */
export function ConfirmButton<T extends { error?: { message?: string; status?: number } | null }>({
  label,
  title,
  description,
  request,
  onDone,
  size,
}: {
  label: string;
  title: string;
  description: string;
  request: () => Promise<T>;
  onDone?: (result: T) => void;
  size?: "sm";
}) {
  const [open, setOpen] = useState(false);
  const { pending, error, submit } = useSubmit();
  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger render={<Button variant="destructive" size={size} />}>
        {label}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <FieldError>{error}</FieldError>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>{t("Cancel")}</AlertDialogCancel>
          <SubmitButton
            type="button"
            variant="destructive"
            pending={pending}
            onClick={() =>
              submit(request, (result) => {
                setOpen(false);
                onDone?.(result);
              })
            }
          >
            {label}
          </SubmitButton>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
