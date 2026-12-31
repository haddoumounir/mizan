import { writeFile } from "node:fs/promises";
import { eq } from "drizzle-orm";
import { answerQuestion } from "../analyst.js";
import { openRouterModel } from "../draft.js";
import { env } from "../env.js";
import { organization } from "../schema.js";
import { evalCompany } from "./company.js";
import { expected, isRight, questions, rightRun } from "./questions.js";

/**
 * Asks a real AI the 50 questions and writes down how many it got right. A question takes two to
 * four requests, and OpenRouter gives 50 free ones a day, so `--from` and `--count` split the work:
 *
 *   pnpm --filter api evals --from 1 --count 12
 */
if (!env.OPENROUTER_API_KEY) throw new Error("Set OPENROUTER_API_KEY to ask a real AI");
const option = (name: string, otherwise: number) => {
  const at = process.argv.indexOf(`--${name}`);
  return at < 0 ? otherwise : Number(process.argv[at + 1]);
};
const from = option("from", 1);
const chosen = questions.slice(from - 1, from - 1 + option("count", questions.length));

const model = openRouterModel(env.OPENROUTER_API_KEY, env.AI_MODEL);
const company = await evalCompany(env.DATABASE_URL);
const results = [];
try {
  for (const [index, question] of chosen.entries()) {
    const wanted = expected(question, await rightRun(question, company.run));
    const started = Date.now();
    const { days, choices } = company;
    const reply = await answerQuestion(
      model,
      question.ask,
      { days, choices, earlier: [] },
      company.run,
    );
    const right = isRight(question, wanted, reply);
    results.push({
      number: from + index,
      ask: question.ask,
      right,
      status: reply.status,
      answer: reply.answer,
      wanted: "refuse" in question ? ["a refusal"] : wanted,
      seconds: Math.round((Date.now() - started) / 1000),
    });
    process.stdout.write(`${right ? "right" : "WRONG"} ${from + index}. ${question.ask}\n`);
  }
} finally {
  await company.database.db.delete(organization).where(eq(organization.id, company.id));
  await company.database.onApplicationShutdown();
}
const right = results.filter((result) => result.right).length;
const file = `eval-results-${from}.json`;
await writeFile(file, `${JSON.stringify({ model: env.AI_MODEL, right, results }, null, 2)}\n`);
process.stdout.write(`${right} of ${results.length} right with ${env.AI_MODEL}. See ${file}\n`);
