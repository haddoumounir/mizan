import { PageHeader } from "@workspace/app/components/page-header";
import { loadLanguage, pageTitle } from "@workspace/app/lib/language";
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
import { t, tl } from "@workspace/ui/lib/language";
import type { GivenRole } from "@/components/role-select";
import { roleNames } from "@/lib/roles";
import { requireCompany } from "@/lib/session";
import { InviteForm } from "./invite-form";
import { CancelInvitation, MemberActions } from "./member-actions";

export const generateMetadata = pageTitle("Team");

export default async function TeamPage() {
  await loadLanguage();
  const { company, member: me, can } = await requireCompany();
  const manages = can({ member: ["update"] }).success;
  const waiting = company.invitations.filter(
    ({ status, expiresAt }) => status === "pending" && new Date(expiresAt) > new Date(),
  );

  return (
    <>
      <PageHeader
        title={t("Team")}
        description={t("Who can see {name}'s data.", { name: company.name })}
      />
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t("Person")}</TableHead>
            <TableHead>{t("Role")}</TableHead>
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
                  <MemberActions memberId={id} role={role as GivenRole} name={user.name} />
                ) : (
                  tl(roleNames[role as CompanyRole])
                )}
              </TableCell>
            </TableRow>
          ))}
          {manages &&
            waiting.map(({ id, email, role }) => (
              <TableRow key={id}>
                <TableCell>
                  <div className="flex items-center gap-2">
                    {email} <Badge variant="outline">{t("Invited")}</Badge>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center justify-between gap-2">
                    {tl(roleNames[role as CompanyRole])}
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
            <CardTitle>{t("Invite someone")}</CardTitle>
            <CardDescription>
              {t(
                "Viewers read everything. Analysts also import sales and write decisions. Admins also approve decisions, and manage the team and settings.",
              )}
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
