import { PageHeader } from "@workspace/app/components/page-header";
import { loadLanguage, pageTitle } from "@workspace/app/lib/language";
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
import { formatCount, formatDate } from "@workspace/ui/lib/dashboardblocks/format";
import { t } from "@workspace/ui/lib/language";
import { listImports, requireCompany } from "@/lib/session";
import { ConfirmDelete } from "./confirm-delete";
import { ImportSales } from "./import-sales";
import { RejectedRows } from "./rejected-rows";

export const generateMetadata = pageTitle("Data");

export default async function DataPage() {
  await loadLanguage();
  const { can } = await requireCompany();
  const imports = await listImports();
  const canImport = can({ data: ["import"] }).success;
  return (
    <>
      <PageHeader title={t("Data")} description={t("The sales behind your company's numbers.")} />
      {canImport && <ImportSales />}
      <Card>
        <CardHeader>
          <CardTitle>{t("Imported files")}</CardTitle>
          <CardDescription>
            {imports.length
              ? t("The last 20. Importing a file again never counts a sale twice.")
              : t("Nothing has been imported yet.")}
          </CardDescription>
        </CardHeader>
        {imports.length > 0 && (
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("File")}</TableHead>
                  <TableHead>{t("Imported")}</TableHead>
                  <TableHead className="text-end">{t("New")}</TableHead>
                  <TableHead className="text-end">{t("Changed")}</TableHead>
                  <TableHead className="text-end">{t("Same")}</TableHead>
                  <TableHead className="text-end">{t("Rejected")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {imports.map(
                  ({ id, fileName, finishedAt, added, updated, unchanged, rejected }) => (
                    <TableRow key={id}>
                      <TableCell className="max-w-64 truncate" title={fileName}>
                        {fileName}
                      </TableCell>
                      <TableCell>{`${formatDate(finishedAt, "date-time")} UTC`}</TableCell>
                      <TableCell className="text-end tabular-nums">{formatCount(added)}</TableCell>
                      <TableCell className="text-end tabular-nums">
                        {formatCount(updated)}
                      </TableCell>
                      <TableCell className="text-end tabular-nums">
                        {formatCount(unchanged)}
                      </TableCell>
                      <TableCell className="text-end tabular-nums">
                        {rejected > 0 && canImport ? (
                          <RejectedRows importId={id} label={formatCount(rejected)} />
                        ) : (
                          formatCount(rejected)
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
