# Mizan

A profit decision platform for retailers: see why profit changed, what is likely to happen next,
and which decision is worth the most.

> **Status: phase 1.** Companies invite their team, connect their own login and staff directory,
> import their sales and see profit, margin and best sellers. Explaining why profit changed comes
> next.

Live: <https://mizan-web-one.vercel.app>, with site admin at <https://mizan-admin-six.vercel.app>

## Quickstart

You need Docker with Compose, Node 24 and pnpm.

```bash
pnpm run up
```

Open <http://localhost:3100>. Emails, such as sign-in codes, arrive at <http://localhost:8025>.
Stop everything with `pnpm run down`. If a port is taken, set `MIZAN_WEB_PORT`, `MIZAN_ADMIN_PORT`
or `MIZAN_PG_PORT`. The admin app is at <http://localhost:3200>.

## Development

```bash
pnpm install
pnpm dev
```

This starts Postgres and the email inbox in Docker, and the web app (port 3100), the admin app (port
3200) and the API (port 4100) with live reload. Stop the full Docker stack first, because it uses the
same ports.

| Command          | What it does                               |
| ---------------- | ------------------------------------------ |
| `pnpm lint`      | Checks formatting and code with Biome      |
| `pnpm format`    | Fixes what Biome can fix                   |
| `pnpm typecheck` | Checks types in every package              |
| `pnpm test`      | Runs the tests against a real Postgres     |
| `pnpm run smoke` | Checks a running Docker stack from outside |
| `pnpm e2e`       | Uses the running Docker stack in a browser |

Add a component with `pnpm dlx shadcn@latest add card -c apps/web`. The sidebar is shadcn's
`sidebar-07`, and the KPI, chart, table and upload blocks come from
[Dashboard Blocks](https://www.dashboardblocks.com) (MIT) in the shadcn directory.

After changing `apps/api/src/auth.ts` in a way that needs new tables, run
`pnpm --filter api auth:schema`. Then, or after changing `company-schema.ts`, run
`pnpm --filter api exec drizzle-kit generate --name <change>`.

## Accounts

| Feature         | How it works                                                                    |
| --------------- | ------------------------------------------------------------------------------- |
| Sign in         | Password, a code by email, or a work account (OpenID Connect)                   |
| Two-factor      | Authenticator app and backup codes. Email codes and work accounts can't skip it |
| Company roles   | Owner, admin, analyst (reads and imports data), viewer (reads data)             |
| Work sign-in    | Off until the company proves, with a DNS record, that it owns its email domain  |
| Staff directory | SCIM 2.0. Groups "Mizan Admins" and "Mizan Analysts" set the role               |
| Passwords       | Must meet the four rules shown while typing. Leaked ones are refused            |

A company's login server and directory can only touch accounts on the domain that company owns.

To make someone a site admin, run `update "user" set role = 'admin' where email = '...'` in the
database. They can then use the admin app: how many people and companies use Mizan, and who is blocked.
It cannot open a company's data.

## Company data

Postgres itself keeps companies apart. Every request for company data runs as a database role that
owns nothing and only sees rows of the open company (row-level security), so a query that forgets its
filter returns too little, never someone else's data. `apps/api/src/isolation.test.ts` tries to break
this for every table, and fails when a new table is not locked.

To add such a table, put it in `company-schema.ts` with `ownCompanyOnly()`, then add to its migration:

```sql
GRANT SELECT, INSERT, UPDATE, DELETE ON "my_table" TO mizan_company;
ALTER TABLE "my_table" FORCE ROW LEVEL SECURITY;
```

Sales come from CSV files of up to 100,000 rows, one row per order line. The browser recognises the
columns, dates and decimals and shows what it will leave out. Rows are published together at the end,
and importing the same file twice changes nothing. Rejected rows can be downloaded with their reasons.
A company without data can load two years of made-up sales.

## Deployment

Every push to `main` deploys `apps/web`, `apps/admin` and `apps/api` to three Vercel projects in Frankfurt, next to
a Neon Postgres database. The API's build updates the database first.

| Project    | Setting              | Value                                                         |
| ---------- | -------------------- | ------------------------------------------------------------- |
| API        | `DATABASE_URL`       | Set by the Neon integration                                   |
| API        | `WEB_URL`            | The web app's public address                                  |
| API        | `ADMIN_URL`          | The admin app's public address                                |
| API        | `BETTER_AUTH_SECRET` | Random, at least 32 characters. Signs sessions                |
| All        | `PROXY_SECRET`       | Random, at least 32 characters. The same in all three         |
| API        | `SMTP_URL`           | With Resend, `smtps://resend:<API key>@smtp.resend.com:465`   |
| API        | `EMAIL_FROM`         | `Mizan <address>`, an address the provider lets you send from |
| Web, admin | `API_URL`            | The API's address                                             |

Check the live site with:

```bash
./scripts/smoke.sh https://mizan-web-one.vercel.app https://mizan-admin-six.vercel.app
```

## Layout

| Path                 | What it holds                           |
| -------------------- | --------------------------------------- |
| `apps/web`           | Next.js, for companies                  |
| `apps/admin`         | Next.js, for site admins                |
| `apps/api`           | NestJS, with Drizzle for Postgres       |
| `packages/app`       | Sign-in, sidebar and API access of both |
| `packages/contracts` | Zod schemas shared by the apps and API  |
| `packages/ui`        | shadcn/ui components and theme          |
| `deploy`             | Dockerfiles                             |
