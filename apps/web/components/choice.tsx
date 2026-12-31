"use client";

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select";
import type { ComponentProps } from "react";

/** One choice from a list. The value `null` stands for no choice, such as "All stores". */
export function Choice<Value extends string | null>({
  items,
  name,
  value,
  defaultValue,
  disabled,
  onValueChange,
  ...trigger
}: {
  items: { value: Value; label: string }[];
  /** Sends the choice with its form. */
  name?: string;
  value?: Value;
  defaultValue?: Value;
  disabled?: boolean;
  onValueChange?: (value: Value) => void;
} & Pick<
  ComponentProps<typeof SelectTrigger>,
  "id" | "className" | "aria-label" | "aria-invalid"
>) {
  return (
    <Select
      items={items}
      name={name}
      value={value}
      defaultValue={defaultValue}
      disabled={disabled}
      // Only values of the list can be chosen.
      onValueChange={(next) => onValueChange?.(next as Value)}
    >
      <SelectTrigger {...trigger}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent
        align="start"
        alignItemWithTrigger={false}
        className="w-auto max-w-(--available-width) min-w-(--anchor-width)"
      >
        <SelectGroup>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
