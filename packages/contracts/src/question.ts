import { z } from "zod";
import { QueryRun } from "./metric.js";

export const NewQuestion = z.object({
  text: z.string().trim().min(3, "Write a question first").max(500),
});

export const Question = z.object({
  id: z.uuid(),
  at: z.iso.datetime(),
  userName: z.string(),
  text: z.string(),
  /** Refused when the sales cannot answer it. Failed when the AI did not, or made up a number. */
  status: z.enum(["asked", "answered", "refused", "failed"]),
  answer: z.string().nullable(),
  /** The queries behind the answer. Every number in it comes from one of them. */
  sources: z.array(QueryRun),
});
export type Question = z.infer<typeof Question>;

export const Questions = z.object({
  /** Whether this Mizan has an AI model to answer with. */
  canAsk: z.boolean(),
  /** How many the company can still ask today. */
  left: z.int(),
  /** Newest first. */
  questions: z.array(Question),
});
export type Questions = z.infer<typeof Questions>;
