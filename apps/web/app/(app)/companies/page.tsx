import { PageHeader } from "@workspace/app/components/page-header";
import { loadLanguage, pageTitle } from "@workspace/app/lib/language";
import { requireSession } from "@workspace/app/lib/session";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { t } from "@workspace/ui/lib/language";
import { redirect } from "next/navigation";
import { listCompanies } from "@/lib/session";
import { CompanyList } from "./company-list";
import { CreateCompanyForm } from "./create-company-form";

export const generateMetadata = pageTitle("Companies");

export default async function CompaniesPage() {
  await loadLanguage();
  const [{ session, user }, companies] = await Promise.all([requireSession(), listCompanies()]);
  // A company of your own needs an account, which someone trying the demo does not have.
  if (user.isAnonymous) redirect("/sign-up");
  return (
    <>
      <PageHeader
        title={t("Your companies")}
        description={t("Each company's data is private to its own team.")}
      />
      {companies.length > 0 && (
        <CompanyList
          companies={companies.map(({ id, name }) => ({ id, name }))}
          openId={session.activeOrganizationId}
        />
      )}
      <Card>
        <CardHeader>
          <CardTitle>{t("Create a company")}</CardTitle>
          <CardDescription>
            {t(
              "You become its owner, and can then invite your team. If your team already uses Mizan, ask them to invite you instead.",
            )}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CreateCompanyForm />
        </CardContent>
      </Card>
    </>
  );
}
