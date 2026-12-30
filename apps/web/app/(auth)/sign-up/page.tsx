import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { destination } from "@/lib/destination";
import { getSession } from "@/lib/session";
import { SignUpForm } from "./sign-up-form";

export const metadata: Metadata = { title: "Create an account" };

export default async function SignUpPage({ searchParams }: PageProps<"/sign-up">) {
  const goTo = destination((await searchParams).next);
  if (await getSession()) redirect(goTo);
  return <SignUpForm goTo={goTo} />;
}
