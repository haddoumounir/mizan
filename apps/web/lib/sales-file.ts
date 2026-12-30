import { api } from "@workspace/app/lib/api";
import {
  maxRowsPerFile,
  maxRowsPerRequest,
  type RawSalesRow,
  type SalesColumn,
  type SalesFormat,
  SalesImport,
} from "@workspace/contracts";
import Papa from "papaparse";
import { z } from "zod";

export type SalesFile = { name: string; headings: string[]; lines: string[][] };
export type ColumnChoice = Partial<Record<SalesColumn, string>>;

export async function readSalesFile(file: File): Promise<SalesFile> {
  const { data } = Papa.parse<string[]>(decode(await file.arrayBuffer()), {
    skipEmptyLines: "greedy",
  });
  const [headings = [], ...lines] = data;
  if (headings.length < 2 || !lines.length) throw new Error("This file has no rows to import.");
  if (new Set(headings).size < headings.length) {
    throw new Error("Two columns have the same heading. Rename one of them.");
  }
  if (lines.length > maxRowsPerFile) {
    throw new Error(`A file can have ${maxRowsPerFile.toLocaleString("en")} rows. Split this one.`);
  }
  return { name: file.name, headings, lines };
}

/** Excel saves CSV files in an older encoding than everything else. */
function decode(bytes: ArrayBuffer) {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

/** The lines of a file, under our own column names. */
export function nameColumns({ headings, lines }: SalesFile, columns: ColumnChoice): RawSalesRow[] {
  const places = Object.entries(columns).map(([key, heading]) => [key, headings.indexOf(heading)]);
  return lines.map((line) =>
    // The API refuses longer values, and none of ours come close.
    Object.fromEntries(places.map(([key, at]) => [key, (line[Number(at)] ?? "").slice(0, 1000)])),
  );
}

/** Sends the rows in parts, then publishes them together. */
export async function sendSales(
  fileName: string,
  format: SalesFormat,
  rows: RawSalesRow[],
  onProgress: (sent: number) => void,
) {
  const start = await api("POST", "/imports", {
    body: { fileName: fileName.slice(0, 200), format },
    answer: z.object({ id: z.uuid() }),
  });
  if (!start.data) return { error: start.error };
  const path = `/imports/${start.data.id}`;

  for (let sent = 0; sent < rows.length; ) {
    const part = nextPart(rows, sent);
    // Row 1 holds the headings.
    const { error } = await retry(() =>
      api("POST", `${path}/rows`, { body: { firstRow: sent + 2, rows: part } }),
    );
    if (error) return { error };
    sent += part.length;
    onProgress(sent);
  }
  return api("POST", `${path}/publish`, { answer: SalesImport });
}

/** As many rows as one request can hold. */
function nextPart(rows: RawSalesRow[], from: number) {
  let to = from;
  for (let size = 0; to < rows.length && to < from + maxRowsPerRequest; to++) {
    size += JSON.stringify(rows[to]).length;
    if (size > 1_000_000 && to > from) break;
  }
  return rows.slice(from, to);
}

/** A part can be sent again safely, so one lost connection does not lose the whole import. */
async function retry<T extends { error?: { status: number } }>(send: () => Promise<T>) {
  for (let attempt = 1; ; attempt++) {
    try {
      const result = await send();
      if (!result.error || result.error.status < 500 || attempt === 4) return result;
    } catch (error) {
      if (attempt === 4) throw error;
    }
    await new Promise((resolve) => setTimeout(resolve, 1000 * 2 ** attempt));
  }
}
