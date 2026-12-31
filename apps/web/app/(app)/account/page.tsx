import { PageHeader } from "@workspace/app/components/page-header";
import { loadLanguage, pageTitle } from "@workspace/app/lib/language";
import { requireSession } from "@workspace/app/lib/session";
import { t } from "@workspace/ui/lib/language";
import { hasPassword } from "@/lib/session";
import { ChangePassword } from "./change-password";
import { TwoFactor } from "./two-factor";

export const generateMetadata = pageTitle("Your account");

export default async function AccountPage() {
  await loadLanguage();
  const [{ user }, password] = await Promise.all([requireSession(), hasPassword()]);
  return (
    <>
      <PageHeader title={t("Your account")} description={user.email} />
      {password ? (
        <>
          <TwoFactor enabled={Boolean(user.twoFactorEnabled)} />
          <ChangePassword />
        </>
      ) : (
        <p>
          {t(
            "You sign in with your work account or an emailed code, so there is no password to manage here.",
          )}
        </p>
      )}
    </>
  );
}
