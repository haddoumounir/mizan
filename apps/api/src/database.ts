import { Logger, type OnApplicationShutdown } from "@nestjs/common";
import { attachDatabasePool } from "@vercel/functions";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

export type Transaction = Parameters<Parameters<NodePgDatabase["transaction"]>[0]>[0];

export class Database implements OnApplicationShutdown {
  private readonly logger = new Logger(Database.name);
  private readonly pool: Pool;
  readonly db: NodePgDatabase;

  constructor(connectionString: string) {
    this.pool = new Pool({ connectionString, connectionTimeoutMillis: 3000 });
    // Without a listener, a dropped idle connection would crash the process.
    this.pool.on("error", (error) => this.logger.error(error));
    // On Vercel, closes idle connections before the function is paused. Does nothing elsewhere.
    attachDatabasePool(this.pool);
    this.db = drizzle({ client: this.pool });
  }

  async onApplicationShutdown() {
    await this.pool.end();
  }
}
