"use client";

import { t, tl } from "@workspace/ui/lib/language";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

type Outcome = { error?: { message?: string; status?: number } | null };

/** Runs one request at a time, keeps its error for the page to show, then refreshes the page. */
export function useSubmit() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();

  const leaving = useRef(false);

  /** Opens another page in full, so that nothing of this one stays. */
  function leave(to: string) {
    leaving.current = true;
    window.location.assign(to);
  }

  function submit<T extends Outcome>(request: () => Promise<T>, onDone?: (result: T) => void) {
    setError(undefined);
    leaving.current = false;
    startTransition(async () => {
      try {
        const result = await request();
        if (result.error) {
          setError(
            result.error.status === 429
              ? t("Too many attempts. Wait a minute, then try again.")
              : tl(result.error.message ?? "Something went wrong. Try again."),
          );
          return;
        }
        onDone?.(result);
        // Safari cancels this when the page is leaving, and Next.js then loads the old page again.
        if (!leaving.current) router.refresh();
      } catch {
        setError(t("Mizan could not be reached. Check your connection and try again."));
      }
    });
  }

  return { pending, error, setError, submit, leave };
}
