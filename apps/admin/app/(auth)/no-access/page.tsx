import { AuthHeader } from "@workspace/app/components/auth-header";
import { SignOutButton } from "@workspace/app/components/sign-out-button";
import { requireSession } from "@workspace/app/lib/session";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "No access" };

export default async function NoAccessPage() {
  const { user } = await requireSession();
  return (
    <div className="flex flex-col gap-6">
      <AuthHeader title="This account is not a site admin">
        You are signed in as {user.email}. Another site admin can give you access.
      </AuthHeader>
      <SignOutButton variant="outline" />
    </div>
  );
}
