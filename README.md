# Mizan

A profit decision platform for retailers: see why profit changed, what is likely to happen next,
and which decision is worth the most.

> **Status: phase 0.** The web app, API and database start and talk to each other.
> Accounts and data import come next.

Live: <https://mizan-web-one.vercel.app>

## Quickstart

You need Docker with Compose, Node 24 and pnpm.

```bash
pnpm run up
```

Open <http://localhost:3100>. Stop everything with `pnpm run down`. If a port is taken, set
`MIZAN_WEB_PORT` or `MIZAN_PG_PORT`.

## Development

```bash
pnpm install
pnpm dev
```

This starts Postgres in Docker, and the web app (port 3100) and API (port 4100) with live reload.
Stop the full Docker stack first, because it uses the same web port.

| Command          | What it does                               |
| ---------------- | ------------------------------------------ |
| `pnpm lint`      | Checks formatting and code with Biome      |
| `pnpm format`    | Fixes what Biome can fix                   |
| `pnpm typecheck` | Checks types in every package              |
| `pnpm test`      | Runs the tests against a real Postgres     |
| `pnpm run smoke` | Checks a running Docker stack from outside |

Add a component with `pnpm dlx shadcn@latest add card -c apps/web`.

## Deployment

Every push to `main` deploys `apps/web` and `apps/api` to two Vercel projects in Frankfurt, next to
a Neon Postgres database. Check the live site with:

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
