import type { IncomingMessage } from "node:http";
import { Module } from "@nestjs/common";
import { AuthModule } from "@thallesp/nestjs-better-auth";
import type { Auth } from "./auth.js";
import { AUTH, DatabaseModule } from "./database.module.js";
import { DirectoryController } from "./directory.controller.js";
import { env } from "./env.js";
import { HealthController } from "./health.controller.js";

/**
 * Sign-in attempts are limited per visitor. This API is reachable without the web app, so anyone
 * could send a made-up address: only believe it from someone who knows the shared secret.
 */
function trustVisitorIp(request: IncomingMessage, _response: unknown, next: () => void) {
  if (request.headers["x-proxy-secret"] !== env.PROXY_SECRET) delete request.headers["x-client-ip"];
  next();
}

@Module({
  imports: [
    DatabaseModule,
    AuthModule.forRootAsync({
      inject: [AUTH],
      useFactory: (auth: Auth) => ({ auth, middleware: trustVisitorIp }),
    }),
  ],
  controllers: [HealthController, DirectoryController],
})
export class AppModule {}
