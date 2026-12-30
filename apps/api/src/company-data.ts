import { Injectable } from "@nestjs/common";
import { sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { Database } from "./database.js";

export type CompanyTransaction = Parameters<Parameters<NodePgDatabase["transaction"]>[0]>[0];

/**
 * The only way to a company's own data. The database user of this API may read everything, so each
 * transaction first gives that up: `mizan_company` sees nothing but the rows of the company named
 * here. A forgotten filter in a query then shows too little, never another company's data.
 */
@Injectable()
export class CompanyData {
  constructor(private readonly database: Database) {}

  run<T>(organizationId: string, work: (tx: CompanyTransaction) => Promise<T>): Promise<T> {
    return this.database.db.transaction(async (tx) => {
      // `true` keeps both until the end of the transaction only, as connections are shared.
      await tx.execute(
        sql`select set_config('role', 'mizan_company', true), set_config('app.organization_id', ${organizationId}, true)`,
      );
      return work(tx);
    });
  }
}
