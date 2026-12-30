"use client";

import { cn } from "@workspace/ui/lib/utils";
import { m } from "motion/react";
import { type ReactNode, useRef, useState } from "react";

/** A working part of the app, always dark. It stays empty until it is seen, then draws itself. */
export function Live({ className, children }: { className?: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [isSeen, setIsSeen] = useState(false);
  const [round, setRound] = useState(0);
  return (
    <m.div
      ref={box}
      className={cn("dark text-foreground", className)}
      // Not a share of the part: on a phone some are taller than the screen.
      viewport={{ once: true, margin: "0px 0px -30% 0px" }}
      onViewportEnter={() => {
        setIsSeen(true);
        // Not for someone who came here with the keyboard: they would lose their place.
        if (!box.current?.contains(document.activeElement)) setRound(1);
      }}
    >
      {/* A new key starts the charts again. The size stays, so nothing on the page moves. */}
      <div
        key={round}
        className={cn("@container flex min-w-0 flex-col gap-4", !isSeen && "opacity-0")}
      >
        {children}
      </div>
    </m.div>
  );
}
