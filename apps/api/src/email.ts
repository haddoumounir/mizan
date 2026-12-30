import { Logger } from "@nestjs/common";
import { createTransport } from "nodemailer";
import { env } from "./env.js";

export type Email = { to: string; subject: string; text: string };
export type SendEmail = (email: Email) => Promise<void>;

const logger = new Logger("Email");
const transport = env.SMTP_URL ? createTransport(env.SMTP_URL) : undefined;

export const sendEmail: SendEmail = async (email) => {
  if (transport) {
    await transport.sendMail({ from: env.EMAIL_FROM, ...email });
    return;
  }
  // Login codes must never end up in the logs of the public site.
  if (process.env.VERCEL) throw new Error("SMTP_URL is not set, so no email can be sent");
  logger.log(`To ${email.to}: ${email.subject}\n${email.text}`);
};
