import { randomUUID } from "node:crypto";
import { CompanyData } from "../company-data.js";
import { Database } from "../database.js";
import { Overviews } from "../overview.js";
import { Queries } from "../queries.js";
import { runnerFor } from "../questions.js";
import { SalesImports } from "../sales-imports.js";
import { organization } from "../schema.js";
import { lastDay } from "./questions.js";

/** A company with the demo sales, and the same queries on it that people and the AI use. */
export async function evalCompany(databaseUrl: string) {
  const database = new Database(databaseUrl);
  const companyData = new CompanyData(database);
  const queries = new Queries(companyData);
  const overviews = new Overviews(companyData);
  const id = `eval-${randomUUID()}`;
  await database.db
    .insert(organization)
    .values({ id, name: "Evaluation", slug: id, createdAt: new Date() });
  await new SalesImports(companyData).addDemo(id, new Date(`${lastDay}T12:00:00Z`));
  const [days, choices] = await Promise.all([queries.days(id), overviews.choices(id)]);
  if (!days) throw new Error("The demo sales are missing");

  return { database, id, days, choices, run: runnerFor(id, queries, overviews) };
}
