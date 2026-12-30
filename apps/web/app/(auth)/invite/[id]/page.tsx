import { AuthHeader } from "@workspace/app/components/auth-header";
import { SignOutButton } from "@workspace/app/components/sign-out-button";
import { getSession } from "@workspace/app/lib/session";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getInvitation } from "@/lib/session";
import { AcceptInvitation } from "./accept-invitation";

export const metadata: Metadata = { title: "Invitation" };

export default async function InvitePage({ params }: PageProps<"/invite/[id]">) {
  const { id } = await params;
  const session = await getSession();
  if (!session || session.user.isAnonymous)
    redirect(`/sign-in?next=/invite/${encodeURIComponent(id)}`);
  const invitation = await getInvitation(id);

  return (
    <div className="flex flex-col gap-6">
      <AuthHeader
        title={
          invitation ? `Join ${invitation.organizationName}` : "This invitation can't be opened"
        }
      >
        {invitation
          ? `${invitation.inviterEmail} invited you to work together on Mizan.`
          : `It may have expired, been cancelled or been sent to an address other than ${session.user.email}. Ask for a new one, or sign in with the address it was sent to.`}
      </AuthHeader>
      {invitation ? <AcceptInvitation invitationId={id} /> : <SignOutButton variant="outline" />}
    </div>
  );
}
