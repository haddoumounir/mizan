"use client";

import { Download04Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { SubmitButton } from "@workspace/app/components/submit-button";
import { useSubmit } from "@workspace/app/lib/use-submit";
import {
  dateFormats,
  guessColumns,
  guessFormat,
  type SalesFormat,
  type SalesImport,
  salesColumns,
} from "@workspace/contracts";
import { Alert, AlertDescription, AlertTitle } from "@workspace/ui/components/alert";
import { Button } from "@workspace/ui/components/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { FileDropzone } from "@workspace/ui/components/dashboardblocks/files";
import { Field, FieldError, FieldGroup, FieldLabel } from "@workspace/ui/components/field";
import { Progress, ProgressLabel, ProgressValue } from "@workspace/ui/components/progress";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table";
import { formatCount } from "@workspace/ui/lib/dashboardblocks/format";
import { t, tl } from "@workspace/ui/lib/language";
import { useMemo, useState } from "react";
import { Choice } from "@/components/choice";
import { downloadCsv } from "@/lib/download";
import {
  type ColumnChoice,
  nameColumns,
  readSalesFile,
  type SalesFile,
  sendSales,
} from "@/lib/sales-file";
import { parseSalesRow } from "@/lib/words";

const count = (rows: number) =>
  rows === 1 ? t("1 row") : t("{rows} rows", { rows: formatCount(rows) });

/** One order with two lines, then one of its products returned. */
const example = [
  salesColumns.map(({ label }) => label),
  ...`1001,1,2026-01-31,TEA-01,Ceramic teapot,Home,Kitchen,PAR,Paris,France,2,48.00,45.00,19.00
1001,2,2026-01-31,BAG-07,Backpack,Accessories,Bags,PAR,Paris,France,1,69.00,69.00,29.00
1002,1,2026-02-03,TEA-01,Ceramic teapot,Home,Kitchen,PAR,Paris,France,-1,48.00,45.00,19.00`
    .split("\n")
    .map((line) => line.split(",")),
];

export function ImportSales() {
  const [file, setFile] = useState<SalesFile>();
  const [result, setResult] = useState<SalesImport>();
  const [problem, setProblem] = useState<string>();

  async function open([picked]: File[], rejected: { message: string }[]) {
    setResult(undefined);
    setProblem(rejected[0]?.message);
    if (!picked) return;
    try {
      setFile(await readSalesFile(picked));
    } catch (error) {
      setProblem(error instanceof Error ? tl(error.message) : t("This file could not be read."));
    }
  }

  if (file) {
    return (
      <CheckFile
        file={file}
        onClose={(finished) => {
          setResult(finished);
          setFile(undefined);
        }}
      />
    );
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("Import sales")}</CardTitle>
        <CardDescription>
          {t(
            "A CSV file with one row per order line: order, date, product, store, quantity, price and cost. You check the columns before anything is saved.",
          )}
        </CardDescription>
        <CardAction>
          <Button
            variant="outline"
            size="sm"
            onClick={() => downloadCsv("sales-example.csv", example)}
          >
            <HugeiconsIcon icon={Download04Icon} aria-hidden data-icon="inline-start" />
            {t("Example file")}
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {result && (
          <Alert role="status">
            <AlertTitle>{t("{fileName} was imported", { fileName: result.fileName })}</AlertTitle>
            <AlertDescription>
              {t(
                "{added} new, {updated} changed, {unchanged} already here and {rejected} rejected.",
                {
                  added: count(result.added),
                  updated: formatCount(result.updated),
                  unchanged: formatCount(result.unchanged),
                  rejected: formatCount(result.rejected),
                },
              )}
            </AlertDescription>
          </Alert>
        )}
        <FileDropzone
          accept=".csv,text/csv"
          maxSize={50 * 1024 * 1024}
          multiple={false}
          title={t("Drop a CSV file here, or choose one")}
          hint={t("Up to 100,000 rows")}
          onFiles={open}
        />
        <FieldError>{problem}</FieldError>
      </CardContent>
    </Card>
  );
}

function CheckFile({
  file,
  onClose,
}: {
  file: SalesFile;
  onClose: (result?: SalesImport) => void;
}) {
  const [columns, setColumns] = useState<ColumnChoice>(() => guessColumns(file.headings));
  const [format, setFormat] = useState<SalesFormat>(() =>
    guessFormat(nameColumns(file, guessColumns(file.headings))),
  );
  const [sent, setSent] = useState(0);
  const { pending, error, submit } = useSubmit();

  const missing = salesColumns.filter((column) => "required" in column && !columns[column.key]);
  const rows = useMemo(() => nameColumns(file, columns), [file, columns]);
  const { ready, problems } = useMemo(() => {
    const problems: { row: number; text: string }[] = [];
    let ready = 0;
    for (const [index, raw] of rows.entries()) {
      const parsed = parseSalesRow(raw, format);
      if (parsed.row) ready += 1;
      else if (problems.length < 5) {
        problems.push({ row: index + 2, text: parsed.problems.join(". ") });
      }
    }
    return { ready, problems };
  }, [rows, format]);
  const shown = salesColumns.filter(({ key }) => columns[key]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("Check {name}", { name: file.name })}</CardTitle>
        <CardDescription>
          {t(
            "Choose which column of your file holds what. We filled in the ones we recognised. Prices and costs are read as euros.",
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <FieldGroup className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {salesColumns.map((column) => {
            const { key, label } = column;
            const required = "required" in column;
            return (
              <Field key={key} data-invalid={required && !columns[key]}>
                <FieldLabel htmlFor={key}>
                  {tl(label)}
                  {!required && <span className="text-muted-foreground">{t(" (optional)")}</span>}
                </FieldLabel>
                <Choice
                  id={key}
                  className="w-full"
                  aria-invalid={required && !columns[key]}
                  disabled={pending}
                  items={[
                    { value: null, label: t("Not in this file") },
                    ...file.headings.map((heading) => ({ value: heading, label: heading })),
                  ]}
                  value={columns[key] ?? null}
                  onValueChange={(heading) =>
                    setColumns({ ...columns, [key]: heading ?? undefined })
                  }
                />
              </Field>
            );
          })}
          <Field>
            <FieldLabel htmlFor="date-format">{t("Dates are written as")}</FieldLabel>
            <Choice
              id="date-format"
              className="w-full"
              disabled={pending}
              value={format.date}
              items={dateFormats.map((option) => ({ value: option, label: option }))}
              onValueChange={(date) => setFormat({ ...format, date })}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="decimal">{t("Amounts are written as")}</FieldLabel>
            <Choice
              id="decimal"
              className="w-full"
              disabled={pending}
              value={format.decimal}
              items={[
                { value: ".", label: "1,234.50" },
                { value: ",", label: "1.234,50" },
              ]}
              onValueChange={(decimal) => setFormat({ ...format, decimal })}
            />
          </Field>
        </FieldGroup>

        {missing.length > 0 ? (
          <Alert variant="destructive">
            <AlertTitle>{t("Some columns are still needed")}</AlertTitle>
            <AlertDescription>{missing.map(({ label }) => tl(label)).join(", ")}</AlertDescription>
          </Alert>
        ) : (
          <>
            {problems.length > 0 && (
              <Alert variant="destructive">
                <AlertTitle>
                  {t("{value} will be left out", { value: count(rows.length - ready) })}
                </AlertTitle>
                <AlertDescription>
                  <ul className="list-inside list-disc">
                    {problems.map(({ row, text }) => (
                      <li key={row}>{t("Row {row}: {text}", { row, text })}</li>
                    ))}
                  </ul>
                </AlertDescription>
              </Alert>
            )}
            <Table>
              <TableCaption>{t("The first rows of your file")}</TableCaption>
              <TableHeader>
                <TableRow>
                  {shown.map(({ key, label }) => (
                    <TableHead key={key}>{tl(label)}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.slice(0, 5).map((row, index) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: these rows never move.
                  <TableRow key={index}>
                    {shown.map(({ key }) => (
                      <TableCell key={key}>{row[key]}</TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </>
        )}
        {pending && (
          <Progress value={(sent / rows.length) * 100}>
            <ProgressLabel>
              {sent < rows.length ? t("Sending your file") : t("Saving the sales")}
            </ProgressLabel>
            <ProgressValue />
          </Progress>
        )}
        <FieldError>{error}</FieldError>
      </CardContent>
      <CardFooter className="gap-2">
        <SubmitButton
          type="button"
          pending={pending}
          disabled={pending || missing.length > 0 || ready === 0}
          onClick={() => {
            setSent(0);
            submit(
              () => sendSales(file.name, format, rows, setSent),
              ({ data }) => onClose(data),
            );
          }}
        >
          {t("Import {ready}", { ready: count(ready) })}
        </SubmitButton>
        <Button variant="outline" disabled={pending} onClick={() => onClose()}>
          {t("Cancel")}
        </Button>
      </CardFooter>
    </Card>
  );
}
