import { PageHeader } from "@workspace/app/components/page-header";
import { loadLanguage, pageTitle } from "@workspace/app/lib/language";
import { t } from "@workspace/ui/lib/language";
import { getDirectory, getLoginServer, requireCompany } from "@/lib/session";
import { DirectorySettings } from "./directory-settings";
import { WorkSignIn } from "./work-sign-in";
import { WorkSignInForm } from "./work-sign-in-form";

export const generateMetadata = pageTitle("Settings");

export default async function SettingsPage() {
  await loadLanguage();
  const { company, can } = await requireCompany();
  if (!can({ organization: ["update"] }).success) {
    return (
      <PageHeader
        title={t("Settings")}
        description={t("Only owners and admins can change these.")}
      />
    );
  }
  const [server, directory] = await Promise.all([getLoginServer(company.id), getDirectory()]);
  return (
    <>
      <PageHeader
        title={t("Settings")}
        description={t("How people get into {name}.", { name: company.name })}
      />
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
