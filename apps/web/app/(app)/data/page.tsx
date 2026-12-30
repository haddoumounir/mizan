import { PageHeader } from "@workspace/app/components/page-header";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table";
import type { Metadata } from "next";
import { listImports, requireCompany } from "@/lib/session";
import { ConfirmDelete } from "./confirm-delete";
import { ImportSales } from "./import-sales";
import { RejectedRows } from "./rejected-rows";

export const metadata: Metadata = { title: "Data" };

const number = new Intl.NumberFormat("en");

export default async function DataPage() {
  const [{ can }, imports] = await Promise.all([requireCompany(), listImports()]);
  const canImport = can({ data: ["import"] }).success;
  return (
    <>
      <PageHeader title="Data" description="The sales behind your company's numbers." />
      {canImport && <ImportSales />}
      <Card>
        <CardHeader>
          <CardTitle>Imported files</CardTitle>
          <CardDescription>
            {imports.length
              ? "The last 20. Importing a file again never counts a sale twice."
              : "Nothing has been imported yet."}
          </CardDescription>
        </CardHeader>
        {imports.length > 0 && (
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>File</TableHead>
                  <TableHead>Imported</TableHead>
                  <TableHead className="text-end">New</TableHead>
                  <TableHead className="text-end">Changed</TableHead>
                  <TableHead className="text-end">Same</TableHead>
                  <TableHead className="text-end">Rejected</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {imports.map(
                  ({ id, fileName, finishedAt, added, updated, unchanged, rejected }) => (
                    <TableRow key={id}>
                      <TableCell className="max-w-64 truncate" title={fileName}>
                        {fileName}
                      </TableCell>
                      <TableCell>{finishedAt.slice(0, 16).replace("T", " ")} UTC</TableCell>
                      <TableCell className="text-end tabular-nums">
                        {number.format(added)}
                      </TableCell>
                      <TableCell className="text-end tabular-nums">
                        {number.format(updated)}
                      </TableCell>
                      <TableCell className="text-end tabular-nums">
                        {number.format(unchanged)}
                      </TableCell>
                      <TableCell className="text-end tabular-nums">
                        {rejected > 0 && canImport ? (
                          <RejectedRows importId={id} label={number.format(rejected)} />
                        ) : (
                          number.format(rejected)
                        )}
                      </TableCell>
                    </TableRow>
                  ),
                )}
              </TableBody>
            </Table>
          </CardContent>
        )}
      </Card>
      {imports.length > 0 && can({ data: ["delete"] }).success && <ConfirmDelete />}
    </>
  );
}
