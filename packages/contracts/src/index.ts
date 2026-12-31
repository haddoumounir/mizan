import { z } from "zod";

export * from "./access.js";
export * from "./decision.js";
export * from "./forecast.js";
export * from "./metric.js";
export * from "./numbers.js";
export * from "./overview.js";
export * from "./password.js";
export * from "./profit-change.js";
export * from "./question.js";
export * from "./sales.js";
export * from "./scenario.js";
export * from "./site.js";

/** What the API's /health endpoint returns. */
export const Health = z.object({ database: z.enum(["up", "down"]) });
export type Health = z.infer<typeof Health>;

/** The company's link to the staff directory that adds and removes people for it. */
export const Directory = z.object({
  verifiedDomains: z.array(z.string()),
  connection: z
    .object({ expiresAt: z.iso.datetime(), lastUsedAt: z.iso.datetime().nullable() })
    .nullable(),
});
export type Directory = z.infer<typeof Directory>;

/** Shown once: only a hash of the token is stored. */
export const DirectoryToken = z.object({ url: z.url(), token: z.string() });
export type DirectoryToken = z.infer<typeof DirectoryToken>;
