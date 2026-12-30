"use client";

import { cn } from "@workspace/ui/lib/utils";
import { m } from "motion/react";
import { type ReactNode, useRef, useState } from "react";

/** A working part of the app, always dark. Its charts draw themselves when they are scrolled to. */
export function Live({ className, children }: { className?: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [round, setRound] = useState(0);
  return (
    <m.div
      ref={box}
      className={cn("dark text-foreground", className)}
      viewport={{ once: true, amount: 0.2 }}
      onViewportEnter={() => {
        // Not for someone who came here with the keyboard: they would lose their place.
        if (!box.current?.contains(document.activeElement)) setRound(1);
      }}
    >
      {/* A new key starts the charts again. The size stays, so nothing on the page moves. */}
      <div key={round} className="@container flex min-w-0 flex-col gap-4">
        {children}
      </div>
    </m.div>
  );
}
