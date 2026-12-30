"use client";

import { cn } from "@workspace/ui/lib/utils";
import Link from "next/link";
import type { ReactNode } from "react";

/** The rows behind a chart. Pointing at one can light up its part of the chart, and the reverse. */
export function ChartList({
  label,
  items,
  onHoverChange,
}: {
  label: string;
  items: {
    name: string;
    /** Left out where the chart does not give each row its own colour. */
    color?: string;
    value: string;
    detail?: ReactNode;
    href?: string | undefined;
    isHovered: boolean;
  }[];
  onHoverChange: (index: number | null) => void;
}) {
  return (
    <ul
      aria-label={label}
      className="grid grid-cols-[auto_minmax(0,1fr)_auto_auto] gap-x-2 text-sm"
    >
      {items.map(({ name, color, value, detail, href, isHovered }, index) => (
        <li
          key={name}
          className="col-span-full grid grid-cols-subgrid items-center rounded-md px-2 py-1 data-hovered:bg-muted"
          data-hovered={isHovered || undefined}
          // Not pointer events: those come before the chart hears that the mouse has left it.
          onMouseEnter={() => onHoverChange(index)}
          onMouseLeave={() => onHoverChange(null)}
        >
          {color && (
            <span aria-hidden className="size-2.5 rounded-full" style={{ background: color }} />
          )}
          {href ? (
            <Link
              className="justify-self-start max-w-full truncate underline-offset-4 hover:underline"
              href={href}
              scroll={false}
            >
              {name}
            </Link>
          ) : (
            <span className={cn("min-w-0 break-words", !color && "col-span-2")}>{name}</span>
          )}
          <span
            className={cn(
              "text-end font-medium tabular-nums",
              detail === undefined && "col-span-2",
            )}
          >
            {value}
          </span>
          {detail !== undefined && (
            <span className="min-w-10 text-end text-muted-foreground tabular-nums">{detail}</span>
          )}
        </li>
      ))}
    </ul>
  );
}
