import { PageHeader } from "@workspace/app/components/page-header";
import type { Metadata } from "next";
import { getDirectory, getLoginServer, requireCompany } from "@/lib/session";
import { DirectorySettings } from "./directory-settings";
import { WorkSignIn } from "./work-sign-in";
import { WorkSignInForm } from "./work-sign-in-form";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { company, can } = await requireCompany();
  if (!can({ organization: ["update"] }).success) {
    return <PageHeader title="Settings" description="Only owners and admins can change these." />;
  }
  const [server, directory] = await Promise.all([getLoginServer(company.id), getDirectory()]);
  return (
    <>
      <PageHeader title="Settings" description={`How people get into ${company.name}.`} />
      {server ? (
        <WorkSignIn
          companyId={company.id}
          domain={server.domain}
          issuer={server.issuer}
          verified={server.domainVerified}
        />
      ) : (
        <WorkSignInForm companyId={company.id} />
      )}
      <DirectorySettings directory={directory} />
    </>
  );
}
