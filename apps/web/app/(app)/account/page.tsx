import { PageHeader } from "@workspace/app/components/page-header";
import { requireSession } from "@workspace/app/lib/session";
import type { Metadata } from "next";
import { hasPassword } from "@/lib/session";
import { ChangePassword } from "./change-password";
import { TwoFactor } from "./two-factor";

export const metadata: Metadata = { title: "Your account" };

export default async function AccountPage() {
  const [{ user }, password] = await Promise.all([requireSession(), hasPassword()]);
  return (
    <>
      <PageHeader title="Your account" description={user.email} />
      {password ? (
        <>
          <TwoFactor enabled={Boolean(user.twoFactorEnabled)} />
          <ChangePassword />
        </>
      ) : (
        <p>
          You sign in with your work account or an emailed code, so there is no password to manage
          here.
        </p>
      )}
    </>
  );
}
