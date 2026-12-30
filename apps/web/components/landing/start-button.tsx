"use client";

import { cn } from "@workspace/ui/lib/utils";
import Link from "next/link";
import { TryDemoButton } from "./try-demo-button";

const pill =
  "inline-flex h-[42px] w-fit shrink-0 items-center justify-center gap-2 rounded-full bg-white px-5 text-base font-medium tracking-[-0.02em] text-black transition-[scale,background-color] duration-200 hover:scale-[0.97] hover:bg-white focus-visible:ring-3 focus-visible:ring-white/60";

/** The one thing every part of the page asks for: open Mizan, as yourself or as a visitor. */
export function StartButton({ signedIn, className }: { signedIn: boolean; className?: string }) {
  return signedIn ? (
    <Link href="/overview" className={cn(pill, className)}>
      Open Mizan
    </Link>
  ) : (
    <TryDemoButton className={cn(pill, className)} />
  );
}
