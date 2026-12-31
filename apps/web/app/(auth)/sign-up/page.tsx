import { loadLanguage, pageTitle } from "@workspace/app/lib/language";
import { hasAccount } from "@workspace/app/lib/session";
import { redirect } from "next/navigation";
import { destination } from "@/lib/destination";
import { SignUpForm } from "./sign-up-form";

export const generateMetadata = pageTitle("Create an account");

export default async function SignUpPage({ searchParams }: PageProps<"/sign-up">) {
  await loadLanguage();
  const goTo = destination((await searchParams).next);
  if (await hasAccount()) redirect(goTo);
  return <SignUpForm goTo={goTo} />;
}
