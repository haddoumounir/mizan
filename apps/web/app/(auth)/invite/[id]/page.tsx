import { AuthHeader } from "@workspace/app/components/auth-header";
import { SignOutButton } from "@workspace/app/components/sign-out-button";
import { loadLanguage, pageTitle } from "@workspace/app/lib/language";
import { getSession } from "@workspace/app/lib/session";
import { t } from "@workspace/ui/lib/language";
import { redirect } from "next/navigation";
import { getInvitation } from "@/lib/session";
import { AcceptInvitation } from "./accept-invitation";

export const generateMetadata = pageTitle("Invitation");

export default async function InvitePage({ params }: PageProps<"/invite/[id]">) {
  await loadLanguage();
  const { id } = await params;
  const session = await getSession();
  if (!session || session.user.isAnonymous)
    redirect(`/sign-in?next=/invite/${encodeURIComponent(id)}`);
  const invitation = await getInvitation(id);

  return (
    <div className="flex flex-col gap-6">
      <AuthHeader
        title={
          invitation
            ? t("Join {organizationName}", { organizationName: invitation.organizationName })
            : t("This invitation can't be opened")
        }
      >
        {invitation
          ? t("{inviterEmail} invited you to work together on Mizan.", {
              inviterEmail: invitation.inviterEmail,
            })
          : t(
              "It may have expired, been cancelled or been sent to an address other than {email}. Ask for a new one, or sign in with the address it was sent to.",
              { email: session.user.email },
            )}
      </AuthHeader>
      {invitation ? <AcceptInvitation invitationId={id} /> : <SignOutButton variant="outline" />}
    </div>
  );
}
