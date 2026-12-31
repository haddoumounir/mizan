import type { IncomingMessage } from "node:http";
import { Module } from "@nestjs/common";
import { AuthModule } from "@thallesp/nestjs-better-auth";
import type { Auth } from "./auth.js";
import { CompanyData } from "./company-data.js";
import { AUTH, DatabaseModule } from "./database.module.js";
import { DecisionsController } from "./decisions.controller.js";
import { Decisions, DRAFT_MODEL } from "./decisions.js";
import { DirectoryController } from "./directory.controller.js";
import { openRouterModel } from "./draft.js";
import { env } from "./env.js";
import { FORECASTER, Forecasts, forecasterAt } from "./forecasts.js";
import { HealthController } from "./health.controller.js";
import { MarginLimits } from "./margin-limits.js";
import { Overviews } from "./overview.js";
import { Queries } from "./queries.js";
import { QuestionsController } from "./questions.controller.js";
import { QuestionLog } from "./questions.js";
import { SalesController } from "./sales.controller.js";
import { SalesImports } from "./sales-imports.js";
import { Scenarios } from "./scenarios.js";
import { SiteController } from "./site.controller.js";

/**
 * Sign-in attempts are limited per visitor. This API is reachable without the web app, so anyone
 * could send a made-up address: only believe it from someone who knows the shared secret.
 */
function trustVisitorIp(request: IncomingMessage, _response: unknown, next: () => void) {
  if (request.headers["x-proxy-secret"] !== env.PROXY_SECRET) delete request.headers["x-client-ip"];
  // Returned, because a failed sign-in request that nobody waits for would stop the whole API.
  return next();
}

@Module({
  imports: [
    DatabaseModule,
    AuthModule.forRootAsync({
      inject: [AUTH],
      useFactory: (auth: Auth) => ({
        auth,
        middleware: trustVisitorIp,
        // Browsers only reach this API through the web and admin apps, never from another site.
        disableTrustedOriginsCors: true,
        // Enough for one part of a sales file. Vercel itself stops at 4.5 MB.
        bodyParser: { json: { limit: "4mb" } },
      }),
    }),
  ],
  controllers: [
    HealthController,
    DirectoryController,
    SalesController,
    DecisionsController,
    QuestionsController,
    SiteController,
  ],
  providers: [
    CompanyData,
    SalesImports,
    Overviews,
    Queries,
    MarginLimits,
    QuestionLog,
    Forecasts,
    Scenarios,
    Decisions,
    {
      provide: FORECASTER,
      useValue: env.FORECAST_URL && forecasterAt(env.FORECAST_URL, env.FORECAST_SECRET),
    },
    {
      provide: DRAFT_MODEL,
      useValue: env.OPENROUTER_API_KEY && openRouterModel(env.OPENROUTER_API_KEY, env.AI_MODEL),
    },
  ],
})
export class AppModule {}
