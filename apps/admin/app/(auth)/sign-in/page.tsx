import { SignInForm } from "@workspace/app/components/sign-in-form";
import { getSession } from "@workspace/app/lib/session";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage() {
  if (await getSession()) redirect("/");
  return <SignInForm goTo="/" />;
}
