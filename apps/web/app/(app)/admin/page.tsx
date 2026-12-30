import { Badge } from "@workspace/ui/components/badge";
import { Button, buttonVariants } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table";
import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { listUsers, requireSession } from "@/lib/session";
import { UserActions } from "./user-actions";

export const metadata: Metadata = { title: "Site admin" };

const pageSize = 25;

export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  const { user: me } = await requireSession();
  if (me.role !== "admin") notFound();
  const params = await searchParams;
  const search = typeof params.q === "string" ? params.q.trim() : "";
  const page = Math.max(1, Number.parseInt(String(params.page), 10) || 1);
  const result = await listUsers(search, page, pageSize);
  const users = result?.users ?? [];
  const total = result?.total ?? 0;
  const link = (to: number) => `/admin?${new URLSearchParams({ q: search, page: String(to) })}`;

  return (
    <>
      <PageHeader title="Site admin" description="Everyone with a Mizan account." />
      <Form action="/admin" className="flex max-w-sm gap-2">
        <Input name="q" type="search" aria-label="Search by email" defaultValue={search} />
        <Button type="submit" variant="outline">
          Search
        </Button>
      </Form>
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
      <div className="flex gap-2">
        {page > 1 && (
          <Link className={buttonVariants({ variant: "outline" })} href={link(page - 1)}>
            Newer
          </Link>
        )}
        {page * pageSize < total && (
          <Link className={buttonVariants({ variant: "outline" })} href={link(page + 1)}>
            Older
          </Link>
        )}
      </div>
    </>
  );
}
