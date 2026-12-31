import type { MetricQuery, ProfitChangeQuery } from "@workspace/contracts";
import { MockLanguageModelV4 } from "ai/test";

type Step = Awaited<ReturnType<MockLanguageModelV4["doGenerate"]>>["content"][number];

/** What the pretend AI does next, one step at a time. Without any left, it is down. */
export const answers: Step[] = [];

const call = (toolName: string, input: object): Step => ({
  type: "tool-call",
  toolCallId: crypto.randomUUID(),
  toolName,
  input: JSON.stringify(input),
});
export const says = (text: string): Step => ({ type: "text", text });
export const sales = (query: Partial<MetricQuery>) => call("query_sales", query);
export const explains = (query: Partial<ProfitChangeQuery>) => call("explain_profit_change", query);
export const refuses = (reason: string) => call("cannot_answer", { reason });

export const model = new MockLanguageModelV4({
  doGenerate: async () => {
    const answer = answers.shift();
    if (!answer) throw new Error("The AI is down");
    return {
      content: [answer],
      finishReason: {
        unified: answer.type === "tool-call" ? "tool-calls" : "stop",
        raw: undefined,
      },
      usage: {
        inputTokens: { total: 1, noCache: 1, cacheRead: undefined, cacheWrite: undefined },
        outputTokens: { total: 1, text: 1, reasoning: undefined },
      },
      warnings: [],
    };
  },
});
