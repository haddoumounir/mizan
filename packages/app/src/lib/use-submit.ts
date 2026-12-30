"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

type Outcome = { error?: { message?: string; status?: number } | null };

/** Runs one request at a time, keeps its error for the page to show, then refreshes the page. */
export function useSubmit() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();

  function submit<T extends Outcome>(request: () => Promise<T>, onDone?: (result: T) => void) {
    setError(undefined);
    startTransition(async () => {
      try {
        const result = await request();
        if (result.error) {
          setError(
            result.error.status === 429
              ? "Too many attempts. Wait a minute, then try again."
              : (result.error.message ?? "Something went wrong. Try again."),
          );
          return;
        }
        onDone?.(result);
        router.refresh();
      } catch {
        setError("Mizan could not be reached. Check your connection and try again.");
      }
    });
  }

  return { pending, error, setError, submit };
}
