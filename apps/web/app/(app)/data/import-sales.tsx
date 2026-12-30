"use client";

import { SubmitButton } from "@workspace/app/components/submit-button";
import { useSubmit } from "@workspace/app/lib/use-submit";
import {
  dateFormats,
  guessColumns,
  guessFormat,
  parseSalesRow,
  type SalesFormat,
  type SalesImport,
  salesColumns,
} from "@workspace/contracts";
import { Alert, AlertDescription, AlertTitle } from "@workspace/ui/components/alert";
import { Button } from "@workspace/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { FileDropzone } from "@workspace/ui/components/dashboardblocks/files";
import { Field, FieldError, FieldGroup, FieldLabel } from "@workspace/ui/components/field";
import { NativeSelect, NativeSelectOption } from "@workspace/ui/components/native-select";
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
import { useMemo, useState } from "react";
import {
  type ColumnChoice,
  nameColumns,
  readSalesFile,
  type SalesFile,
  sendSales,
} from "@/lib/sales-file";

const count = (rows: number) => `${rows.toLocaleString("en")} ${rows === 1 ? "row" : "rows"}`;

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
      setProblem(error instanceof Error ? error.message : "This file could not be read.");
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
        <CardTitle>Import sales</CardTitle>
        <CardDescription>
          A CSV file with one row per order line: order, date, product, store, quantity, price and
          cost. You check the columns before anything is saved.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {result && (
          <Alert role="status">
            <AlertTitle>{result.fileName} was imported</AlertTitle>
            <AlertDescription>
              {count(result.added)} new, {result.updated.toLocaleString("en")} changed,{" "}
              {result.unchanged.toLocaleString("en")} already here and{" "}
              {result.rejected.toLocaleString("en")} rejected.
            </AlertDescription>
          </Alert>
        )}
        <FileDropzone
          accept=".csv,text/csv"
          maxSize={50 * 1024 * 1024}
          multiple={false}
          title="Drop a CSV file here, or choose one"
          hint="Up to 100,000 rows"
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
        <CardTitle>Check {file.name}</CardTitle>
        <CardDescription>
          Choose which column of your file holds what. We filled in the ones we recognised. Prices
          and costs are read as euros.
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
                  {label}
                  {!required && <span className="text-muted-foreground"> (optional)</span>}
                </FieldLabel>
                <NativeSelect
                  id={key}
                  className="w-full"
                  aria-invalid={required && !columns[key]}
                  disabled={pending}
                  value={columns[key] ?? ""}
                  onChange={({ target }) =>
                    setColumns({ ...columns, [key]: target.value || undefined })
                  }
                >
                  <NativeSelectOption value="">Not in this file</NativeSelectOption>
                  {file.headings.map((heading) => (
                    <NativeSelectOption key={heading} value={heading}>
                      {heading}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </Field>
            );
          })}
          <Field>
            <FieldLabel htmlFor="date-format">Dates are written as</FieldLabel>
            <NativeSelect
              id="date-format"
              className="w-full"
              disabled={pending}
              value={format.date}
              onChange={({ target }) =>
                setFormat({ ...format, date: target.value as SalesFormat["date"] })
              }
            >
              {dateFormats.map((option) => (
                <NativeSelectOption key={option}>{option}</NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
          <Field>
            <FieldLabel htmlFor="decimal">Amounts are written as</FieldLabel>
            <NativeSelect
              id="decimal"
              className="w-full"
              disabled={pending}
              value={format.decimal}
              onChange={({ target }) =>
                setFormat({ ...format, decimal: target.value as SalesFormat["decimal"] })
              }
            >
              <NativeSelectOption value=".">1,234.50</NativeSelectOption>
              <NativeSelectOption value=",">1.234,50</NativeSelectOption>
            </NativeSelect>
          </Field>
        </FieldGroup>

        {missing.length > 0 ? (
          <Alert variant="destructive">
            <AlertTitle>Some columns are still needed</AlertTitle>
            <AlertDescription>{missing.map(({ label }) => label).join(", ")}</AlertDescription>
          </Alert>
        ) : (
          <>
            {problems.length > 0 && (
              <Alert variant="destructive">
                <AlertTitle>{count(rows.length - ready)} will be left out</AlertTitle>
                <AlertDescription>
                  <ul className="list-inside list-disc">
                    {problems.map(({ row, text }) => (
                      <li key={row}>
                        Row {row}: {text}
                      </li>
                    ))}
                  </ul>
                </AlertDescription>
              </Alert>
            )}
            <Table>
              <TableCaption>The first rows of your file</TableCaption>
              <TableHeader>
                <TableRow>
                  {shown.map(({ key, label }) => (
                    <TableHead key={key}>{label}</TableHead>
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
              {sent < rows.length ? "Sending your file" : "Saving the sales"}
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
          Import {count(ready)}
        </SubmitButton>
        <Button variant="outline" disabled={pending} onClick={() => onClose()}>
          Cancel
        </Button>
      </CardFooter>
    </Card>
  );
}
