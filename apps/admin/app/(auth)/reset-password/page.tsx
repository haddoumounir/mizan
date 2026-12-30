import { ResetPasswordForm } from "@workspace/app/components/reset-password-form";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Reset your password" };

export default function ResetPasswordPage() {
  return <ResetPasswordForm />;
}
