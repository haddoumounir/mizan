import { PageHeader } from "@workspace/app/components/page-header";
import type { CompanyRole } from "@workspace/contracts";
import { Badge } from "@workspace/ui/components/badge";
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
import { roleNames } from "@/lib/roles";
import { requireCompany } from "@/lib/session";
import { InviteForm } from "./invite-form";
import { CancelInvitation, MemberActions } from "./member-actions";

export const metadata: Metadata = { title: "Team" };

export default async function TeamPage() {
  const { company, member: me, can } = await requireCompany();
  const manages = can({ member: ["update"] }).success;
  const waiting = company.invitations.filter(
    ({ status, expiresAt }) => status === "pending" && new Date(expiresAt) > new Date(),
  );

  return (
    <>
      <PageHeader title="Team" description={`Who can see ${company.name}'s data.`} />
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Person</TableHead>
            <TableHead>Role</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {company.members.map(({ id, role, user }) => (
            <TableRow key={id}>
              <TableCell>
                <div>{user.name}</div>
                {role !== "demo" && <div className="text-muted-foreground">{user.email}</div>}
              </TableCell>
              <TableCell>
                {manages && id !== me.id && role !== "owner" ? (
                  <MemberActions memberId={id} role={role as CompanyRole} name={user.name} />
                ) : (
                  roleNames[role as CompanyRole]
                )}
              </TableCell>
            </TableRow>
          ))}
          {manages &&
            waiting.map(({ id, email, role }) => (
              <TableRow key={id}>
                <TableCell>
                  <div className="flex items-center gap-2">
                    {email} <Badge variant="outline">Invited</Badge>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center justify-between gap-2">
                    {roleNames[role as CompanyRole]}
                    <CancelInvitation invitationId={id} email={email} />
                  </div>
                </TableCell>
              </TableRow>
            ))}
        </TableBody>
      </Table>
      {manages && (
        <Card>
          <CardHeader>
            <CardTitle>Invite someone</CardTitle>
            <CardDescription>
              Viewers read everything. Analysts also import sales and write decisions. Admins also
              approve decisions, and manage the team and settings.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <InviteForm />
          </CardContent>
        </Card>
      )}
    </>
  );
}
