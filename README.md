# Mizan

A profit decision platform for retailers: see why profit changed, what is likely to happen next,
and which decision is worth the most.

> **Status: phase 1.** People can create accounts and companies, invite their team and connect
> their company's own login and staff directory. Data import comes next.

Live: <https://mizan-web-one.vercel.app>

## Quickstart

You need Docker with Compose, Node 24 and pnpm.

```bash
pnpm run up
```

Open <http://localhost:3100>. Emails, such as sign-in codes, arrive at <http://localhost:8025>. Stop everything with `pnpm run down`. If a port is taken, set
`MIZAN_WEB_PORT` or `MIZAN_PG_PORT`.

## Development

```bash
pnpm install
pnpm dev
```

This starts Postgres and the email inbox in Docker, and the web app (port 3100) and API (port 4100) with live reload.
Stop the full Docker stack first, because it uses the same web port.

| Command          | What it does                               |
| ---------------- | ------------------------------------------ |
| `pnpm lint`      | Checks formatting and code with Biome      |
| `pnpm format`    | Fixes what Biome can fix                   |
| `pnpm typecheck` | Checks types in every package              |
| `pnpm test`      | Runs the tests against a real Postgres     |
| `pnpm run smoke` | Checks a running Docker stack from outside |
| `pnpm e2e`       | Uses the running Docker stack in a browser |

Add a component with `pnpm dlx shadcn@latest add card -c apps/web`.

After changing `apps/api/src/auth.ts` in a way that needs new tables, run
`pnpm --filter api auth:schema`, then `pnpm --filter api exec drizzle-kit generate --name <change>`.

## Accounts

| Feature          | How it works                                                                    |
| ---------------- | ------------------------------------------------------------------------------- |
| Sign in          | Password, a code by email, or a work account (OpenID Connect)                   |
| Two-factor       | Authenticator app and backup codes. Email codes and work accounts can't skip it |
| Company roles    | Owner, admin, analyst (reads and imports data), viewer (reads data)             |
| Work sign-in     | Off until the company proves, with a DNS record, that it owns its email domain  |
| Staff directory  | SCIM 2.0. Groups "Mizan Admins" and "Mizan Analysts" set the role               |
| Leaked passwords | Refused, using Have I Been Pwned                                                |

A company's login server and directory can only touch accounts on the domain that company owns.

To make someone a site admin, run `update "user" set role = 'admin' where email = '...'` in the
database. They can then block accounts at `/admin`.

## Deployment

Every push to `main` deploys `apps/web` and `apps/api` to two Vercel projects in Frankfurt, next to
a Neon Postgres database. The API's build updates the database first.

| Project | Setting              | Value                                                         |
| ------- | -------------------- | ------------------------------------------------------------- |
| API     | `DATABASE_URL`       | Set by the Neon integration                                   |
| API     | `WEB_URL`            | The web app's public address                                  |
| API     | `BETTER_AUTH_SECRET` | Random, at least 32 characters. Signs sessions                |
| Both    | `PROXY_SECRET`       | Random, at least 32 characters. The same in both              |
| API     | `SMTP_URL`           | `smtps://user:password@host`. No email is sent without it     |
| API     | `EMAIL_FROM`         | `Mizan <address>`, an address the provider lets you send from |
| Web     | `API_URL`            | The API's address                                             |

Check the live site with:

```bash
./scripts/smoke.sh https://mizan-web-one.vercel.app
```

## Layout

| Path                 | What it holds                             |
| -------------------- | ----------------------------------------- |
| `apps/web`           | Next.js                                   |
| `apps/api`           | NestJS, with Drizzle for Postgres         |
| `packages/contracts` | Zod schemas shared by the web app and API |
| `packages/ui`        | shadcn/ui components and theme            |
| `deploy`             | Dockerfiles                               |
