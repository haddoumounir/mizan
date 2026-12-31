import { SignInForm } from "@workspace/app/components/sign-in-form";
import { loadLanguage, pageTitle } from "@workspace/app/lib/language";
import { hasAccount } from "@workspace/app/lib/session";
import { t, tl } from "@workspace/ui/lib/language";
import { redirect } from "next/navigation";
import { destination } from "@/lib/destination";

export const generateMetadata = pageTitle("Sign in");

/** Reasons the API gives when a work account is refused. */
const workErrors: Record<string, string> = {
  email_not_allowed: "Your work account uses an email outside your company's domain.",
  two_factor_required: "This account uses two-factor. Sign in with your password.",
  not_in_directory: "Your company has not given you access to Mizan. Ask your IT team.",
  "account not linked": "Sign in with your password once to confirm your email, then try again.",
};

export default async function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  await loadLanguage();
  const { next, error } = await searchParams;
  const goTo = destination(next);
  if (await hasAccount()) redirect(goTo);
  const problem =
    typeof error === "string"
      ? tl(workErrors[error] ?? "") || t("Your work account could not sign in. Try again.")
      : undefined;
  return (
    <SignInForm
      goTo={goTo}
      problem={problem}
      signUpHref={goTo === "/overview" ? "/sign-up" : `/sign-up?next=${goTo}`}
    />
  );
}
