import { z } from "zod";
import { english } from "./numbers.js";

/** What a sales file can hold: one row per order line. `names` are the headings we recognise. */
export const salesColumns = [
  { key: "order", label: "Order", required: true, names: ["order number", "order id", "invoice"] },
  { key: "line", label: "Order line", names: ["line", "line number", "line item", "row"] },
  {
    key: "date",
    label: "Date",
    required: true,
    names: ["order date", "sale date", "invoice date"],
  },
  { key: "sku", label: "Product code", required: true, names: ["sku", "product id", "productkey"] },
  { key: "product", label: "Product name", names: ["product", "item", "description"] },
  { key: "category", label: "Category", names: ["product category"] },
  { key: "subcategory", label: "Subcategory", names: ["sub category", "product subcategory"] },
  { key: "store", label: "Store code", required: true, names: ["store", "store id", "storekey"] },
  { key: "storeName", label: "Store name", names: ["shop", "shop name"] },
  { key: "country", label: "Country", names: ["store country", "market"] },
  { key: "quantity", label: "Quantity", required: true, names: ["qty", "units", "units sold"] },
  { key: "listPrice", label: "List price", names: ["unit price", "full price", "rrp"] },
  { key: "price", label: "Price paid per unit", required: true, names: ["net price", "price"] },
  { key: "cost", label: "Cost per unit", required: true, names: ["unit cost", "cost"] },
] as const satisfies readonly { key: string; label: string; required?: true; names: string[] }[];

export type SalesColumn = (typeof salesColumns)[number]["key"];
const columnKeys = salesColumns.map(({ key }) => key) as [SalesColumn, ...SalesColumn[]];
const requiredKeys = salesColumns.flatMap((c) => ("required" in c ? [c.key] : []));

export const dateFormats = ["YYYY-MM-DD", "DD/MM/YYYY", "MM/DD/YYYY"] as const;

/** How the file writes dates and decimals, because 01/02/2026 and 1,250 can each mean two things. */
export const SalesFormat = z.object({
  date: z.enum(dateFormats),
  decimal: z.enum([".", ","]),
});
export type SalesFormat = z.infer<typeof SalesFormat>;

/** One row as the file has it, under our own column names. */
export const RawSalesRow = z.partialRecord(z.enum(columnKeys), z.string().max(1000));
export type RawSalesRow = z.infer<typeof RawSalesRow>;

/** A checked row. Amounts stay text, so that no cent is lost before Postgres stores them. */
export type SalesRow = {
  order: string;
  line: string;
  date: string;
  sku: string;
  product: string | null;
  category: string | null;
  subcategory: string | null;
  store: string;
  storeName: string | null;
  country: string | null;
  quantity: string;
  listPrice: string | null;
  price: string;
  cost: string;
};

const grouped = { ".": /^-?\d{1,3}(,\d{3})+(\.\d+)?$/, ",": /^-?\d{1,3}(\.\d{3})+(,\d+)?$/ };
const plain = { ".": /^-?\d+(\.\d+)?$/, ",": /^-?\d+(,\d+)?$/ };

function readNumber(text: string, decimal: SalesFormat["decimal"]) {
  // Spaces, including the non-breaking ones Excel writes, only separate thousands.
  const compact = text.replace(/\s/g, "");
  if (!plain[decimal].test(compact) && !grouped[decimal].test(compact)) return undefined;
  const thousands = decimal === "." ? "," : ".";
  const number = compact.replaceAll(thousands, "").replace(decimal, ".");
  return Math.abs(Number(number)) < 1e9 ? number : undefined;
}

function readDate(text: string, format: SalesFormat["date"]) {
  // A time after the date is allowed, and ignored.
  const parts = /^(\d{1,4})[-/.](\d{1,2})[-/.](\d{1,4})(?:[T ].*)?$/.exec(text)?.slice(1);
  if (!parts) return undefined;
  const [a = "", b = "", c = ""] = parts;
  const [year, month, day] =
    format === "YYYY-MM-DD" ? [a, b, c] : format === "DD/MM/YYYY" ? [c, b, a] : [c, a, b];
  if (!/^(19|20)\d\d$/.test(year)) return undefined;
  const date = `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  const real = new Date(`${date}T00:00:00Z`);
  // Rejects days that do not exist, such as 31 February.
  return !Number.isNaN(real.getTime()) && real.toISOString().startsWith(date) ? date : undefined;
}

/** Checks one row. Used for the preview in the browser, and again by the API. */
export function parseSalesRow(
  raw: RawSalesRow,
  format: SalesFormat,
  { t } = english,
): { row: SalesRow; problems?: undefined } | { row?: undefined; problems: string[] } {
  const problems: string[] = [];
  const text = (key: SalesColumn) => raw[key]?.trim() || null;
  const label = (key: SalesColumn) =>
    t(salesColumns.find((column) => column.key === key)?.label ?? key);

  for (const key of requiredKeys)
    if (!text(key)) problems.push(t("{column} is missing", { column: label(key) }));
  for (const key of columnKeys) {
    if ((text(key)?.length ?? 0) > 200)
      problems.push(t("{column} is longer than 200 characters", { column: label(key) }));
  }

  function number(key: SalesColumn, { allowNegative = false } = {}) {
    const value = text(key);
    if (value === null) return null;
    const result = readNumber(value, format.decimal);
    if (result === undefined)
      problems.push(
        t("{column} is not a number: {value}", { column: label(key), value: value.slice(0, 40) }),
      );
    else if (!allowNegative && Number(result) < 0)
      problems.push(t("{column} is negative", { column: label(key) }));
    return result ?? null;
  }

  const written = text("date");
  const date = written && readDate(written, format.date);
  if (written && !date)
    problems.push(
      t("Date is not {format}: {value}", { format: format.date, value: written.slice(0, 40) }),
    );
  // Returned goods are sold in negative quantities.
  const quantity = number("quantity", { allowNegative: true });
  if (quantity !== null && Number(quantity) === 0) problems.push(t("Quantity is zero"));
  const listPrice = number("listPrice");
  const price = number("price");
  const cost = number("cost");

  const order = text("order");
  const sku = text("sku");
  const store = text("store");
  if (problems.length || !order || !sku || !store || !date || !quantity || !price || !cost) {
    return { problems };
  }
  return {
    row: {
      order,
      // Without line numbers, a product can appear once per order.
      line: text("line") ?? sku,
      date,
      sku,
      product: text("product"),
      category: text("category"),
      subcategory: text("subcategory"),
      store,
      storeName: text("storeName"),
      country: text("country"),
      quantity,
      listPrice,
      price,
      cost,
    },
  };
}

/** Files are sent in parts, because one request can only hold a few megabytes. */
export const maxRowsPerRequest = 1000;
export const maxRowsPerFile = 100_000;

export const NewImport = z.object({
  fileName: z.string().trim().min(1).max(200),
  format: SalesFormat,
});
export type NewImport = z.infer<typeof NewImport>;

export const ImportRows = z.object({
  /** Where the first of these rows is in the file, counted like a spreadsheet: headings are row 1. */
  firstRow: z
    .number()
    .int()
    .min(2)
    .max(maxRowsPerFile + 1),
  rows: z.array(RawSalesRow).min(1).max(maxRowsPerRequest),
});
export type ImportRows = z.infer<typeof ImportRows>;

export const SalesImport = z.object({
  id: z.uuid(),
  fileName: z.string(),
  finishedAt: z.iso.datetime(),
  added: z.number(),
  updated: z.number(),
  unchanged: z.number(),
  rejected: z.number(),
});
export type SalesImport = z.infer<typeof SalesImport>;

export const RejectedRow = z.object({ row: z.number(), problem: z.string(), data: RawSalesRow });
export type RejectedRow = z.infer<typeof RejectedRow>;

/** The heading in a file that most likely holds each of our columns. */
export function guessColumns(headings: string[]): Partial<Record<SalesColumn, string>> {
  const simple = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  const free = new Set(headings.filter((heading) => heading.trim()));
  const guesses: Partial<Record<SalesColumn, string>> = {};
  // Exact labels first, so that "Price" is not taken before a better match is seen.
  for (const depth of [0, 1, 2, 3, 4]) {
    for (const { key, label, names } of salesColumns) {
      const name = [label, ...names][depth];
      const match = name && [...free].find((heading) => simple(heading) === simple(name));
      if (!match || guesses[key]) continue;
      guesses[key] = match;
      free.delete(match);
    }
  }
  return guesses;
}

/** How a file most likely writes dates and decimals. Day first when both orders are possible. */
export function guessFormat(rows: RawSalesRow[]): SalesFormat {
  const dates = rows.map(({ date = "" }) => date.trim());
  const amounts = rows.flatMap(({ price = "", cost = "", listPrice = "" }) => [
    price,
    cost,
    listPrice,
  ]);
  return {
    date: dates.some((date) => /^\d{4}/.test(date))
      ? "YYYY-MM-DD"
      : dates.some((date) => Number(date.split(/[-/.]/)[1]) > 12)
        ? "MM/DD/YYYY"
        : "DD/MM/YYYY",
    // Three digits after a comma are thousands, any other number of digits are decimals.
    decimal: amounts.some((amount) => /,(\d{1,2}|\d{4,})$/.test(amount.trim())) ? "," : ".",
  };
}
