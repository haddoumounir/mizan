"use client";

import { api } from "@workspace/app/lib/api";
import { useSubmit } from "@workspace/app/lib/use-submit";
import { RejectedRow, salesColumns } from "@workspace/contracts";
import { Button } from "@workspace/ui/components/button";
import { FieldError } from "@workspace/ui/components/field";
import { t, tl } from "@workspace/ui/lib/language";
import { z } from "zod";
import { downloadCsv } from "@/lib/download";

/** Downloads the rows that were not imported, each with its reason, to correct and import again. */
export function RejectedRows({ importId, label }: { importId: string; label: string }) {
  const { pending, error, submit } = useSubmit();

  function save(rows: RejectedRow[]) {
    const headings = [t("Row"), t("Problem"), ...salesColumns.map((column) => tl(column.label))];
    const lines = rows.map(({ row, problem, data }) => [
      row,
      problem,
      ...salesColumns.map(({ key }) => data[key] ?? ""),
    ]);
    downloadCsv("rejected-rows.csv", [headings, ...lines]);
  }

  return (
    <>
      <Button
        variant="link"
        disabled={pending}
        aria-label={t("Download {label} rejected rows", { label })}
        onClick={() =>
          submit(
            () => api("GET", `/imports/${importId}/rejected`, { answer: z.array(RejectedRow) }),
            ({ data }) => save(data ?? []),
          )
        }
      >
        {label}
      </Button>
      <FieldError>{error}</FieldError>
    </>
  );
}
