import type { z } from "zod";

/** Calls one of our own API routes from the browser, and answers the way `useSubmit` expects. */
export async function api<T extends z.ZodType>(
  method: "GET" | "POST" | "DELETE",
  path: string,
  { body, answer }: { body?: unknown; answer?: T } = {},
): Promise<{ data?: z.infer<T>; error?: { status: number; message?: string } }> {
  const response = await fetch(`/api${path}`, {
    method,
    ...(body !== undefined && {
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
  });
  const reply = response.status === 204 ? undefined : await response.json().catch(() => undefined);
  if (!response.ok) return { error: { status: response.status, message: reply?.message } };
  return { data: answer?.parse(reply) };
}
