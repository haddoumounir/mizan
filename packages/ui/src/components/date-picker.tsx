"use client";

import { Calendar03Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useState } from "react";
import { enUS } from "react-day-picker/locale/en-US";
import { fr } from "react-day-picker/locale/fr";
import { dayIn, formatDate } from "@workspace/ui/lib/dashboardblocks/format";
import { currentLanguage, t } from "@workspace/ui/lib/language";
import { Button } from "@workspace/ui/components/button";
import { Calendar } from "@workspace/ui/components/calendar";
import { FieldLabel } from "@workspace/ui/components/field";
import { Popover, PopoverContent, PopoverTrigger } from "@workspace/ui/components/popover";

/** A label, and a button that opens a calendar. A day is written as `YYYY-MM-DD`, in no time zone. */
export function DatePicker({
  id,
  label,
  value,
  first,
  last,
  defaultMonth = last,
  onValueChange,
}: {
  id: string;
  label: string;
  /** Empty until a day is chosen. */
  value?: string | undefined;
  /** The first and last day that can be chosen. */
  first: string;
  last: string;
  /** A day of the month to open on when nothing is chosen. */
  defaultMonth?: string;
  onValueChange: (day: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const labelId = `${id}-label`;
  return (
    <>
      <FieldLabel id={labelId} htmlFor={id}>
        {label}
      </FieldLabel>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <Button
              id={id}
              variant="secondary"
              className="w-full justify-between font-normal"
              // Both, or a screen reader would read the label and not the day.
              aria-labelledby={`${labelId} ${id}`}
            />
          }
        >
          {value ? formatDate(value, "date") : t("Choose a day")}
          <HugeiconsIcon icon={Calendar03Icon} aria-hidden className="text-muted-foreground" />
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start" aria-labelledby={labelId}>
          <Calendar
            mode="single"
            required
            autoFocus
            timeZone="UTC"
            locale={currentLanguage() === "fr" ? fr : enUS}
            selected={value ? new Date(value) : undefined}
            defaultMonth={new Date(value ?? defaultMonth)}
            startMonth={new Date(first)}
            endMonth={new Date(last)}
            disabled={{ before: new Date(first), after: new Date(last) }}
            onSelect={(day) => {
              setOpen(false);
              onValueChange(dayIn(day, "UTC"));
            }}
          />
        </PopoverContent>
      </Popover>
    </>
  );
}
