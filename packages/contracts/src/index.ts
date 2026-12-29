import { z } from "zod";

/** What the API's /health endpoint returns. */
export const Health = z.object({
  database: z.enum(["up", "down"]),
});
export type Health = z.infer<typeof Health>;
