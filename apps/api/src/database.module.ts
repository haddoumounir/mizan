import { Global, Module } from "@nestjs/common";
import { createAuth } from "./auth.js";
import { Database } from "./database.js";
import { sendEmail } from "./email.js";
import { env } from "./env.js";

export const AUTH = Symbol("AUTH");

@Global()
@Module({
  providers: [
    { provide: Database, useFactory: () => new Database(env.DATABASE_URL) },
    {
      provide: AUTH,
      inject: [Database],
      useFactory: (database: Database) =>
        createAuth({
          database,
          sendEmail,
          webUrl: env.WEB_URL,
          adminUrl: env.ADMIN_URL,
          secret: env.BETTER_AUTH_SECRET,
        }),
    },
  ],
  exports: [Database, AUTH],
})
export class DatabaseModule {}
