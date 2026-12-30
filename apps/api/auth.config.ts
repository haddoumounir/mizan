// Only for the Better Auth command line: generating the schema and creating the first admin.
import { createAuth } from "./src/auth.js";
import { Database } from "./src/database.js";
import { sendEmail } from "./src/email.js";
import { env } from "./src/env.js";

export const auth = createAuth({
  database: new Database(env.DATABASE_URL),
  sendEmail,
  webUrl: env.WEB_URL,
  adminUrl: env.ADMIN_URL,
  secret: env.BETTER_AUTH_SECRET,
});
