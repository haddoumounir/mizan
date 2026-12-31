import { toCsv } from "@workspace/ui/lib/dashboardblocks/csv";

/** Saves a table as a file that Excel opens with the right accents, thanks to the mark in front. */
export function downloadCsv(name: string, lines: Parameters<typeof toCsv>[0]) {
  const file = new Blob(["\uFEFF", toCsv(lines)], { type: "text/csv" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = name;
  link.click();
  URL.revokeObjectURL(link.href);
}
