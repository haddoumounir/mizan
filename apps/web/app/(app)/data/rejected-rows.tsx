"use client";

import { api } from "@workspace/app/lib/api";
import { useSubmit } from "@workspace/app/lib/use-submit";
import { RejectedRow, salesColumns } from "@workspace/contracts";
import { Button } from "@workspace/ui/components/button";
import { FieldError } from "@workspace/ui/components/field";
import { toCsv } from "@workspace/ui/lib/dashboardblocks/csv";
import { z } from "zod";

/** Downloads the rows that were not imported, each with its reason, to correct and import again. */
export function RejectedRows({ importId, label }: { importId: string; label: string }) {
  const { pending, error, submit } = useSubmit();

  function save(rows: RejectedRow[]) {
    const headings = ["Row", "Problem", ...salesColumns.map((column) => column.label)];
    const lines = rows.map(({ row, problem, data }) => [
      row,
      problem,
      ...salesColumns.map(({ key }) => data[key] ?? ""),
    ]);
    // Excel only reads accents correctly when the file starts with this mark.
    const file = new Blob(["\uFEFF", toCsv([headings, ...lines])], { type: "text/csv" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = "rejected-rows.csv";
    link.click();
    URL.revokeObjectURL(link.href);
  }

  return (
    <>
      <Button
        variant="link"
        disabled={pending}
        aria-label={`Download ${label} rejected rows`}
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
