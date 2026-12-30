"use client";

import { ScrollArea } from "@workspace/ui/components/scroll-area";
import { usePathname } from "next/navigation";
import { type ComponentProps, useEffect, useLayoutEffect, useRef } from "react";

// Browsers only remember where the document was scrolled to, not a part of it.
// shortcut: forgotten on reload, keep it in sessionStorage if people miss it.
const positions = new Map<string, number>();
/** The page that the back or forward button is opening. */
let returningTo: string | null = null;

/**
 * Scrolls a page once it has a height, which it only gets on larger screens. Phones scroll the
 * document, so that the browser can hide its address bar.
 */
export function PageScroll(props: Omit<ComponentProps<typeof ScrollArea>, "viewport">) {
  const path = usePathname();
  const viewport = useRef<HTMLDivElement>(null);

  const shown = useRef<string>(null);

  useEffect(() => {
    const goBack = () => {
      const to = window.location.pathname;
      // Next.js may show the page before this runs, or only after it.
      if (shown.current !== to) returningTo = to;
      else if (viewport.current) viewport.current.scrollTop = positions.get(to) ?? 0;
    };
    window.addEventListener("popstate", goBack);
    return () => window.removeEventListener("popstate", goBack);
  }, []);

  useLayoutEffect(() => {
    if (viewport.current) {
      viewport.current.scrollTop = returningTo === path ? (positions.get(path) ?? 0) : 0;
    }
    returningTo = null;
    shown.current = path;
  }, [path]);

  return (
    <ScrollArea
      fitWidth
      {...props}
      viewport={{
        ref: viewport,
        onScroll: ({ currentTarget }) => positions.set(path, currentTarget.scrollTop),
      }}
    />
  );
}
