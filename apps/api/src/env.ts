import { z } from "zod";

const Env = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  PORT: z.coerce.number().int().min(1).max(65535).default(4100),
  /** Where people open the app. Used in links, cookies and origin checks. */
  WEB_URL: z.url({ protocol: /^https?$/ }),
  /** Where site admins open the admin app. */
  ADMIN_URL: z.url({ protocol: /^https?$/ }),
  BETTER_AUTH_SECRET: z.string().min(32),
  /** Shared with the web app, which uses it to vouch for the visitor's IP address. */
  PROXY_SECRET: z.string().min(32),
  /** Without it, emails are printed in local development and refused in production. */
  SMTP_URL: z.url({ protocol: /^smtps?$/ }).optional(),
  /** Turns on AI drafts. Without it, everything else still works. */
  OPENROUTER_API_KEY: z.string().min(1).optional(),
  /** The model that writes them, by its name on OpenRouter. Only free ones, so it never costs money. */
  AI_MODEL: z
    .string()
    .regex(/^openrouter\/free$|:free$/, "Only free OpenRouter models are allowed")
    .default("z-ai/glm-5.3:free"),
  /** The Python service in services/forecast. Without it, there are no forecasts. */
  FORECAST_URL: z.url({ protocol: /^https?$/ }).optional(),
  /** The same as in the service. Only needed where others can reach it too. */
  FORECAST_SECRET: z.string().min(32).optional(),
  EMAIL_FROM: z.string().default("Mizan <mizan@localhost>"),
});

export const env = Env.parse(process.env);
