import { Controller, Get, Logger, ServiceUnavailableException } from "@nestjs/common";
import type { Health } from "@workspace/contracts";
import { Database } from "./database.js";

@Controller("health")
export class HealthController {
  private readonly logger = new Logger(HealthController.name);

  constructor(private readonly database: Database) {}

  @Get()
  async check(): Promise<Health> {
    try {
      await this.database.db.execute("select 1");
      return { database: "up" };
    } catch (error) {
      this.logger.error(error);
      throw new ServiceUnavailableException({ database: "down" } satisfies Health);
    }
  }
}
