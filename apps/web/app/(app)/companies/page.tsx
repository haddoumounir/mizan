import { PageHeader } from "@workspace/app/components/page-header";
import { requireSession } from "@workspace/app/lib/session";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { listCompanies } from "@/lib/session";
import { CompanyList } from "./company-list";
import { CreateCompanyForm } from "./create-company-form";

export const metadata: Metadata = { title: "Companies" };

export default async function CompaniesPage() {
  const [{ session, user }, companies] = await Promise.all([requireSession(), listCompanies()]);
  // A company of your own needs an account, which someone trying the demo does not have.
  if (user.isAnonymous) redirect("/sign-up");
  return (
    <>
      <PageHeader
        title="Your companies"
        description="Each company's data is private to its own team."
      />
      {companies.length > 0 && (
        <CompanyList
          companies={companies.map(({ id, name }) => ({ id, name }))}
          openId={session.activeOrganizationId}
        />
      )}
      <Card>
        <CardHeader>
          <CardTitle>Create a company</CardTitle>
          <CardDescription>
            You become its owner, and can then invite your team. If your team already uses Mizan,
            ask them to invite you instead.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CreateCompanyForm />
        </CardContent>
      </Card>
    </>
  );
}
