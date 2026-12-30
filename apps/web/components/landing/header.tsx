"use client";

import { Brand } from "@workspace/app/components/brand";
import { cn } from "@workspace/ui/lib/utils";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { StartButton } from "./start-button";

const links = [
  { label: "Causes", href: "#causes" },
  { label: "Decisions", href: "#decisions" },
  { label: "Questions", href: "#questions" },
];

/** Where the middle of the header is on the screen. */
const headerMiddle = 48;

function onScroll(notify: () => void) {
  // Caught on the way down, because on larger screens a part of the page scrolls, not the page.
  const options = { capture: true, passive: true };
  document.addEventListener("scroll", notify, options);
  window.addEventListener("resize", notify);
  return () => {
    document.removeEventListener("scroll", notify, options);
    window.removeEventListener("resize", notify);
  };
}

/** Whether the part of the page under the header is dark. The last one wins, as it lies on top. */
function isOverDark() {
  const under = [...document.querySelectorAll<HTMLElement>("[data-section-theme]")].filter(
    (section) => {
      const { top, bottom } = section.getBoundingClientRect();
      return top <= headerMiddle && bottom > headerMiddle;
    },
  );
  return under.at(-1)?.dataset.sectionTheme !== "light";
}

export function LandingHeader({ signedIn }: { signedIn: boolean }) {
  const dark = useSyncExternalStore(onScroll, isOverDark, () => true);
  const glass = cn(
    "flex h-[50px] items-center gap-1 rounded-full p-1 backdrop-blur-md transition-colors duration-300",
    dark
      ? "bg-white/15 shadow-[inset_1px_1px_1px_0_rgba(255,255,255,0.4),inset_-1px_-1px_1px_0_rgba(255,255,255,0.2)]"
      : "bg-white/70 shadow-[inset_1px_1px_1px_0_rgba(255,255,255,0.7),inset_0_0_0_1px_rgba(0,0,0,0.05)]",
  );
  const link = cn(
    "inline-flex h-[42px] items-center rounded-full px-4 text-[15px] font-medium whitespace-nowrap transition-colors duration-300 lg:px-5",
    dark ? "hover:bg-white/10" : "hover:bg-black/5",
  );
  return (
    <header
      className={cn(
        "fixed inset-x-4 top-4 z-50 mx-auto flex max-w-[1100px] justify-between transition-colors duration-300 sm:top-6",
        // The logo follows the page under it, not the visitor's light or dark setting.
        dark
          ? "text-white [--primary-foreground:#000] [--primary:#fff]"
          : "text-black [--primary-foreground:#fff] [--primary:#000]",
      )}
    >
      <div className={cn(glass, "px-3 sm:px-4")}>
        <Brand />
      </div>
      <nav aria-label="Main" className={glass}>
        {links.map(({ label, href }) => (
          <a key={href} href={href} className={cn(link, "hidden md:inline-flex")}>
            {label}
          </a>
        ))}
        {!signedIn && (
          <Link href="/sign-in" className={link}>
            Sign in
          </Link>
        )}
        <StartButton signedIn={signedIn} className="bg-black text-white hover:bg-black" />
      </nav>
    </header>
  );
}
