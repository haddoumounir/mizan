/** Where to go after signing in. Only invitations can be asked for, never another site. */
export const destination = (next: unknown) =>
  typeof next === "string" && /^\/invite\/[\w-]+$/.test(next) ? next : "/overview";
