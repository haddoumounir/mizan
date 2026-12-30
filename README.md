# Mizan

A profit decision platform for retailers: see why profit changed, what is likely to happen next,
and which decision is worth the most.

> **Status: phase 3.** Companies invite their team, connect their own login and staff directory,
> import their sales, see how profit is doing and why it changed, test a new price, cost or discount,
> and approve the decision. An analyst that answers questions comes next.

Live: <https://mizan-web-one.vercel.app>, with site admin at <https://mizan-admin-six.vercel.app>

## Built with

|                  |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Frontend**     | [![Next.js](https://img.shields.io/badge/Next.js-1f2937?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org) [![React](https://img.shields.io/badge/React-1f2937?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev) [![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-1f2937?style=for-the-badge&logo=tailwindcss&logoColor=06B6D4)](https://tailwindcss.com) [![shadcn/ui](https://img.shields.io/badge/shadcn%2Fui-1f2937?style=for-the-badge&logo=shadcnui&logoColor=white)](https://ui.shadcn.com)                                                                                                                                                                                                                               |
| **Backend**      | [![Node.js](https://img.shields.io/badge/Node.js-1f2937?style=for-the-badge&logo=nodedotjs&logoColor=5FA04E)](https://nodejs.org) [![NestJS](https://img.shields.io/badge/NestJS-1f2937?style=for-the-badge&logo=nestjs&logoColor=E0234E)](https://nestjs.com) [![Better Auth](https://img.shields.io/badge/Better%20Auth-1f2937?style=for-the-badge&logo=betterauth&logoColor=white)](https://better-auth.com) [![Zod](https://img.shields.io/badge/Zod-1f2937?style=for-the-badge&logo=zod&logoColor=408AFF)](https://zod.dev)                                                                                                                                                                                                                                                      |
| **Data**         | [![PostgreSQL](https://img.shields.io/badge/PostgreSQL-1f2937?style=for-the-badge&logo=postgresql&logoColor=4169E1)](https://www.postgresql.org) [![Drizzle](https://img.shields.io/badge/Drizzle-1f2937?style=for-the-badge&logo=drizzle&logoColor=C5F74F)](https://orm.drizzle.team) [![Neon](https://img.shields.io/badge/Neon-1f2937?style=for-the-badge&logo=neon&logoColor=34D59A)](https://neon.com)                                                                                                                                                                                                                                                                                                                                                                           |
| **AI and email** | [![Vercel AI SDK](https://img.shields.io/badge/Vercel%20AI%20SDK-1f2937?style=for-the-badge&logo=vercel&logoColor=white)](https://ai-sdk.dev) [![OpenRouter](https://img.shields.io/badge/OpenRouter-1f2937?style=for-the-badge&logo=openrouter&logoColor=94A3B8)](https://openrouter.ai) [![Resend](https://img.shields.io/badge/Resend-1f2937?style=for-the-badge&logo=resend&logoColor=white)](https://resend.com)                                                                                                                                                                                                                                                                                                                                                                 |
| **Tools**        | [![TypeScript](https://img.shields.io/badge/TypeScript-1f2937?style=for-the-badge&logo=typescript&logoColor=3178C6)](https://www.typescriptlang.org) [![Turborepo](https://img.shields.io/badge/Turborepo-1f2937?style=for-the-badge&logo=turborepo&logoColor=FF1E56)](https://turborepo.com) [![pnpm](https://img.shields.io/badge/pnpm-1f2937?style=for-the-badge&logo=pnpm&logoColor=F69220)](https://pnpm.io) [![Biome](https://img.shields.io/badge/Biome-1f2937?style=for-the-badge&logo=biome&logoColor=60A5FA)](https://biomejs.dev) [![Vitest](https://img.shields.io/badge/Vitest-1f2937?style=for-the-badge&logo=vitest&logoColor=00FF74)](https://vitest.dev) [![Playwright](https://img.shields.io/badge/Playwright-1f2937?style=for-the-badge)](https://playwright.dev) |
| **Delivery**     | [![Docker](https://img.shields.io/badge/Docker-1f2937?style=for-the-badge&logo=docker&logoColor=6172FF)](https://www.docker.com) [![GitHub Actions](https://img.shields.io/badge/GitHub%20Actions-1f2937?style=for-the-badge&logo=githubactions&logoColor=2088FF)](https://github.com/features/actions) [![Vercel](https://img.shields.io/badge/Vercel-1f2937?style=for-the-badge&logo=vercel&logoColor=white)](https://vercel.com)                                                                                                                                                                                                                                                                                                                                                   |

## Architecture

```mermaid
flowchart TB
  directory["Company's staff directory"]
  team(["Company team"])
  siteAdmin(["Site admin"])

  subgraph vercel[" "]
    web["<b>Web app</b><br>Next.js"]
    admin["<b>Admin app</b><br>Next.js"]
    api["<b>API</b><br>NestJS, Better Auth, Drizzle"]
  end

  db[("<b>Postgres</b> on Neon<br>row-level security per company")]
  login["Company's login server"]
  ai["OpenRouter<br>free AI models"]
  mail["Resend<br>emails"]

  directory -- "SCIM" --> web
  team --> web
  siteAdmin --> admin
  web -- "forwards /api" --> api
  admin -- "forwards /api" --> api
  api -- "SQL" --> db
  api -- "OpenID Connect" --> login
  api -- "decision drafts" --> ai
  api -- "codes, invitations" --> mail
```

The three apps in the box run on Vercel, in Frankfurt. Browsers only talk to the web and admin apps,
which pass `/api` on to the API. That keeps the login cookie on the site's own address. The API is
the only part that reaches the database, and Postgres itself keeps companies apart
([how](#company-data)). All three check data with the same Zod schemas from `packages/contracts`.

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
`sidebar-07`, and the KPI, chart, waterfall, table, history and upload blocks come from
[Dashboard Blocks](https://www.dashboardblocks.com) (MIT) in the shadcn directory. The charts on
Overview and Profit change come from [Bklit UI](https://bklit.com) (MIT).

After changing `apps/api/src/auth.ts` in a way that needs new tables, run
`pnpm --filter api auth:schema`. Then, or after changing `company-schema.ts`, run
`pnpm --filter api exec drizzle-kit generate --name <change>`.

## Accounts

| Feature         | How it works                                                                    |
| --------------- | ------------------------------------------------------------------------------- |
| Sign in         | Password, a code by email, or a work account (OpenID Connect)                   |
| Two-factor      | Authenticator app and backup codes. Email codes and work accounts can't skip it |
| Company roles   | Owner, admin, analyst (imports data, writes decisions), viewer (reads)          |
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
-- Leave out what nobody may do, such as UPDATE and DELETE for a history.
GRANT SELECT, INSERT, UPDATE, DELETE ON "my_table" TO mizan_company;
ALTER TABLE "my_table" FORCE ROW LEVEL SECURITY;
```

Sales come from CSV files of up to 100,000 rows, one row per order line. The browser recognises the
columns, dates and decimals and shows what it will leave out. Amounts are read and shown as euros. Rows are published together at the end,
and importing the same file twice changes nothing. Rejected rows can be downloaded with their reasons.
A company without data can load two years of made-up sales.

## Why profit changed

Revenue, gross profit and units are defined once, in `apps/api/src/metrics.ts`, and every page uses
those definitions. Gross profit is what customers paid, minus what the goods cost, with returns taken
off.

The profit page compares a period with the same number of days before it, and splits the change into
causes that always add up to it:

| Cause     | What changed                                             | For each group                  |
| --------- | -------------------------------------------------------- | ------------------------------- |
| Price     | What customers paid per unit                             | q1 × (p1 − p0)                  |
| Unit cost | What a unit cost to buy                                  | −q1 × (c1 − c0)                 |
| Volume    | Units in total, as if every group grew at the same speed | (Q1 ÷ Q0 − 1) × q0 × (p0 − c0)  |
| Mix       | Groups that grew faster or slower than that              | (q1 − q0 × Q1 ÷ Q0) × (p0 − c0) |
| New       | Groups sold only now                                     | All their profit                |
| Dropped   | Groups sold only before                                  | All the profit they made, lost  |

q is units, p and c the average price and cost per unit, Q all units, and 0 and 1 the period before and
the current one. **The split changes the answer, not the total.** By category, a move from cheap to
expensive boots looks like a higher price. By product, it is mix. Price and cost use the new number of
units, so the effect of both changing at once is counted there.

`explain-profit.test.ts` checks this with an example worked out by hand and on 5,000 random companies.
On a million sales, twice what one company can import, the slowest page query took 0.7 seconds on a
laptop.

## Scenarios and decisions

A scenario changes the price, the unit cost or the average discount of any part of the sales. The
**break-even point** needs no guess about customers: it is the change in units that leaves gross
profit where it was.

```
break-even = old profit per unit ÷ new profit per unit − 1
```

At a 55% margin, a 3% price rise pays off unless units fall by more than 5.2% (0.03 ÷ 0.58). What
customers will really do cannot be read from past sales, so the person testing the change says how
strongly they react, and sees three cases: half of that, exactly that, and one and a half times that.

```
new units = old units × (new price ÷ old price) ^ −sensitivity
```

The formula is one function, `packages/contracts/src/scenario.ts`. The browser uses it while a slider
moves, and the API uses it again on the real sales when the scenario is saved.

A saved scenario keeps its sales, assumptions and results, so an approved decision still shows the
numbers it was made on after new sales arrive. A decision goes from draft to waiting for approval,
and an owner or admin approves or rejects it. Each step carries the version the person was looking at,
so nobody approves a text that changed meanwhile. Postgres itself refuses to change a saved scenario
or the history, and to delete a decision.

**AI drafts are optional.** With an OpenRouter key, a button writes a first draft with the
Vercel AI SDK. The AI gets the numbers on the page and nothing else. Its text is thrown away when it
contains a number that is not among them, and it is only a suggestion until a person saves it. The
check compares digits: it does not catch a number written as a word, or a right number in a wrong sentence.
A company can ask for 20 drafts a day.

The PDF is one page unless the text is long, and is made with React PDF.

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
| API        | `OPENROUTER_API_KEY` | Optional. Turns on AI drafts. See below                       |
| API        | `AI_MODEL`           | Optional. `z-ai/glm-5.3:free` unless set                      |
| Web, admin | `API_URL`            | The API's address                                             |

AI drafts run on [OpenRouter](https://openrouter.ai), and only on its free models: the API does not
start with a paid one. `AI_MODEL` must support structured outputs. Mizan only uses providers that do
not collect the data, which rules out most free models. OpenRouter allows 50 free requests a day for
the whole site, or 1,000 once the account has bought 10 credits.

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
