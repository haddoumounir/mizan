import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module.js";
import { env } from "./env.js";

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    // Better Auth reads its own requests. AuthModule adds the parsers back for every other route.
    bodyParser: false,
  });
  app.enableShutdownHooks();
  await app.listen(env.PORT);
}

// Not awaited: Vercel only starts the server once this file has finished loading.
bootstrap();
