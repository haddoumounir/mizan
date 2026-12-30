import { PageHeader } from "@workspace/app/components/page-header";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table";
import type { Metadata } from "next";
import { Pages } from "@/components/pages";
import { Search } from "@/components/search";
import { listCompanies, readSearch, requireSiteAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Companies" };

export default async function CompaniesPage({ searchParams }: PageProps<"/companies">) {
  await requireSiteAdmin();
  const { search, page } = readSearch(await searchParams);
  const { companies, total } = await listCompanies(search, page);
  return (
    <>
      <PageHeader title="Companies" description="Every company that uses Mizan." />
      <Search action="/companies" label="Search by name" value={search} />
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Company</TableHead>
            <TableHead>Since</TableHead>
            <TableHead className="text-end">People</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {companies.map(({ id, name, createdAt, members }) => (
            <TableRow key={id}>
              <TableCell>{name}</TableCell>
              <TableCell>{createdAt}</TableCell>
              <TableCell className="text-end tabular-nums">{members}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {companies.length === 0 && <p className="text-muted-foreground">No company matches.</p>}
      <Pages path="/companies" search={search} page={page} total={total} />
    </>
  );
}
