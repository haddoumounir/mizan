import "server-only";
import { createAuthClient } from "better-auth/client";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import type { z } from "zod";
import { plugins } from "./auth-plugins";
import { visitorHeaders } from "./visitor";

/** The API client for server components. */
export const client = createAuthClient({ baseURL: process.env.API_URL, plugins });

/** The visitor's own cookies, so the API answers as if they had asked it themselves. */
async function asVisitor() {
  const incoming = await headers();
  return { cookie: incoming.get("cookie") ?? "", ...visitorHeaders(incoming) };
}

/** Asks something through the client above. Throws when the API itself is failing. */
export async function ask<T>(
  call: (fetchOptions: {
    headers: Record<string, string>;
    cache: "no-store";
  }) => Promise<{ data: T | null; error: { status: number; message?: string } | null }>,
): Promise<T | null> {
  const { data, error } = await call({ headers: await asVisitor(), cache: "no-store" });
  if (error && (error.status === 0 || error.status >= 500 || error.status === 429)) {
    throw new Error(`The API answered ${error.status}: ${error.message}`);
  }
  return data;
}

/**
 * Reads one of our own API routes, and checks that the answer has the agreed shape. What does not
 * exist, or belongs to another company, shows the "not found" page.
 */
export async function read<T extends z.ZodType>(path: string, schema: T): Promise<z.infer<T>> {
  const response = await fetch(`${process.env.API_URL}/api${path}`, {
    headers: await asVisitor(),
    cache: "no-store",
  });
  if (response.status === 404) notFound();
  if (!response.ok) throw new Error(`The API answered ${response.status} for ${path}`);
  return schema.parse(await response.json());
}

export const getSession = cache(() => ask((fetchOptions) => client.getSession({ fetchOptions })));

/** Whether this visitor signed in with an account. Someone trying the demo did not. */
export async function hasAccount() {
  const session = await getSession();
  return Boolean(session && !session.user.isAnonymous);
}

export async function requireSession() {
  return (await getSession()) ?? redirect("/sign-in");
}
