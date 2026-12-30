import { BadRequestException } from "@nestjs/common";
import type { z } from "zod";

/** What was sent, when it has the agreed shape. Otherwise the caller hears what is wrong with it. */
export function check<T extends z.ZodType>(schema: T, value: unknown): z.infer<T> {
  const { data, error } = schema.safeParse(value);
  if (error) throw new BadRequestException(error.issues[0]?.message ?? "This is not valid");
  return data;
}
