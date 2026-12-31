import { ResetPasswordForm } from "@workspace/app/components/reset-password-form";
import { loadLanguage, pageTitle } from "@workspace/app/lib/language";

export const generateMetadata = pageTitle("Reset your password");

export default async function ResetPasswordPage() {
  await loadLanguage();
  return <ResetPasswordForm />;
}
