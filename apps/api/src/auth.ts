import { scim } from "@better-auth/scim";
import { sso } from "@better-auth/sso";
import { waitUntil } from "@vercel/functions";
import { passwordRules, roles } from "@workspace/contracts";
import { type BetterAuthOptions, betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import {
  admin,
  anonymous,
  emailOTP,
  haveIBeenPwned,
  organization,
  twoFactor,
} from "better-auth/plugins";
import { defaultAc, userAc } from "better-auth/plugins/admin/access";
import { asc, eq } from "drizzle-orm";
import type { Database } from "./database.js";
import { openDemo } from "./demo.js";
import { directoryIdentity, directoryProjection, resolveSsoUser } from "./directory.js";
import type { SendEmail } from "./email.js";
import * as schema from "./schema.js";

/** Each field that sets a password. Signing in is left out: it must not explain a refusal. */
const newPasswordFields: Record<string, string> = {
  "/sign-up/email": "password",
  "/email-otp/reset-password": "password",
  "/reset-password": "newPassword",
  "/change-password": "newPassword",
};

type Options = {
  database: Database;
  sendEmail: SendEmail;
  webUrl: string;
  adminUrl: string;
  secret: string;
};

const subjects = {
  "sign-in": "Your Mizan sign-in code",
  "email-verification": "Confirm your email for Mizan",
  "forget-password": "Reset your Mizan password",
  "change-email": "Confirm your new email for Mizan",
};

export function authOptions({ database, sendEmail, webUrl, adminUrl, secret }: Options) {
  const { db } = database;
  return {
    appName: "Mizan",
    baseURL: webUrl,
    trustedOrigins: [adminUrl],
    secret,
    database: drizzleAdapter(db, { provider: "pg", schema, transaction: true }),
    // In Postgres, because every serverless instance has its own memory.
    rateLimit: {
      storage: "database",
      // Each demo saves thousands of rows.
      customRules: {
        "/sign-in/anonymous": { window: 60 * 60, max: 5 },
        // Read for every page, also by a whole office behind one address. Nothing to guess here.
        "/get-session": false,
        "/organization/list": false,
        "/organization/get-full-organization": false,
      },
    },
    advanced: {
      // Set by the web app, see trustVisitorIp in app.module.ts.
      ipAddress: { ipAddressHeaders: ["x-client-ip"] },
      // Answer before the email is sent, so response times do not reveal who has an account.
      backgroundTasks: { handler: waitUntil },
    },
    account: { encryptOAuthTokens: true },
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      revokeSessionsOnPasswordReset: true,
      onExistingUserSignUp: ({ user }) =>
        sendEmail({
          to: user.email,
          subject: "You already have a Mizan account",
          text: `Someone tried to sign up with your email. If it was you, sign in: ${webUrl}/sign-in`,
        }),
    },
    emailVerification: { sendOnSignIn: true, autoSignInAfterVerification: true },
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        // Vercel compiles without strict types, where the body would be unknown.
        const body = ctx.body as Record<string, unknown> | undefined;
        const field = newPasswordFields[ctx.path];
        if (field) {
          const value = String(body?.[field] ?? "");
          const broken = passwordRules.find((rule) => !rule.pattern.test(value));
          if (broken) {
            throw new APIError("BAD_REQUEST", { message: `Your password needs: ${broken.text}` });
          }
        }
        // One login server per company, named after it. Its admins are then the only ones to manage
        // it, and nobody can take another company's name.
        if (
          ctx.path === "/sso/register" &&
          (!body?.organizationId || body.providerId !== body.organizationId)
        ) {
          throw new APIError("BAD_REQUEST", { message: "providerId must be your company's id" });
        }
        if (["/sso/register", "/sso/update-provider"].includes(ctx.path) && body?.samlConfig) {
          throw new APIError("BAD_REQUEST", { message: "Only OpenID Connect is supported" });
        }
      }),
    },
    databaseHooks: {
      user: {
        create: {
          // Before the session is made, so that it opens on the demo company.
          after: async ({ id, isAnonymous }) => {
            if (isAnonymous) await openDemo(database, id);
          },
        },
      },
      session: {
        create: {
          // Open the first company after signing in.
          before: async (session) => {
            const [membership] = await db
              .select({ organizationId: schema.member.organizationId })
              .from(schema.member)
              .where(eq(schema.member.userId, session.userId))
              .orderBy(asc(schema.member.createdAt))
              .limit(1);
            return {
              data: { ...session, activeOrganizationId: membership?.organizationId ?? null },
            };
          },
        },
      },
    },
    plugins: [
      organization({
        roles,
        organizationLimit: 5,
        allowUserToCreateOrganization: ({ isAnonymous }) => !isAnonymous,
        disableOrganizationDeletion: true,
        requireEmailVerificationOnInvitation: true,
        sendInvitationEmail: ({ id, email, organization, inviter }) =>
          sendEmail({
            to: email,
            subject: `Join ${organization.name} on Mizan`,
            text: `${inviter.user.name} invited you: ${webUrl}/invite/${id}`,
          }),
      }),
      emailOTP({
        disableSignUp: true,
        overrideDefaultEmailVerification: true,
        sendVerificationOnSignUp: true,
        storeOTP: "hashed",
        sendVerificationOTP: async ({ email, otp, type }, ctx) => {
          // Better Auth does not ask for a second factor after an email code. Sending no code
          // makes these accounts use their password, which does.
          if (type === "sign-in") {
            const found = await ctx?.context.internalAdapter.findUserByEmail(email);
            if ((found?.user as { twoFactorEnabled?: boolean } | undefined)?.twoFactorEnabled)
              return;
          }
          await sendEmail({
            to: email,
            subject: subjects[type],
            text: `Your code is ${otp}. It works for 5 minutes.`,
          });
        },
      }),
      twoFactor(),
      // Only for the demo. removeOldDemos deletes these accounts together with their companies.
      anonymous({ generateName: () => "Demo visitor", disableDeleteAnonymousUser: true }),
      admin({
        roles: {
          user: userAc,
          // The site owner can block accounts, but not open a company's private data by signing in
          // as someone else or changing their password.
          admin: defaultAc.newRole({
            user: ["list", "get", "ban", "set-role"],
            session: [],
          }),
        },
      }),
      haveIBeenPwned(),
      sso({
        domainVerification: { enabled: true, tokenPrefix: "mizan" },
        resolveUser: resolveSsoUser,
      }),
      scim({
        connections: [],
        managedConnections: { credentialHashSecret: `scim:${secret}` },
        compatibility: { microsoftEntra: { acceptLegacyGroupSchema: true } },
        identity: directoryIdentity,
        projection: directoryProjection,
      }),
    ],
  } satisfies BetterAuthOptions;
}

export const createAuth = (options: Options) => betterAuth(authOptions(options));

export type Auth = ReturnType<typeof createAuth>;
