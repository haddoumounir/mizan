import { PageHeader } from "@workspace/app/components/page-header";
import { Badge } from "@workspace/ui/components/badge";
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
import { listAccounts, readSearch, requireSiteAdmin } from "@/lib/session";
import { UserActions } from "./user-actions";

export const metadata: Metadata = { title: "Accounts" };

export default async function AccountsPage({ searchParams }: PageProps<"/accounts">) {
  const me = await requireSiteAdmin();
  const { search, page } = readSearch(await searchParams);
  const result = await listAccounts(search, page);
  const users = result?.users ?? [];

  return (
    <>
      <PageHeader title="Accounts" description="Everyone with a Mizan account." />
      <Search action="/accounts" label="Search by email" value={search} />
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Person</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map(({ id, name, email, emailVerified, banned, role }) => (
            <TableRow key={id}>
              <TableCell>
                <div>{name}</div>
                <div className="text-muted-foreground">{email}</div>
              </TableCell>
              <TableCell>
                <div className="flex flex-wrap gap-1">
                  {role === "admin" && <Badge>Site admin</Badge>}
                  {banned && <Badge variant="destructive">Blocked</Badge>}
                  {!emailVerified && <Badge variant="outline">Email not confirmed</Badge>}
                </div>
              </TableCell>
              <TableCell>
                {id !== me.id && (
                  <UserActions
                    userId={id}
                    name={name}
                    blocked={Boolean(banned)}
                    siteAdmin={role === "admin"}
                  />
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {users.length === 0 && <p className="text-muted-foreground">Nobody matches.</p>}
      <Pages path="/accounts" search={search} page={page} total={result?.total ?? 0} />
    </>
  );
}
