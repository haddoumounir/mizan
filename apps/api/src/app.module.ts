import { Module } from "@nestjs/common";
import { Database } from "./database.js";
import { env } from "./env.js";
import { HealthController } from "./health.controller.js";

@Module({
  controllers: [HealthController],
  providers: [{ provide: Database, useFactory: () => new Database(env.DATABASE_URL) }],
})
export class AppModule {}
