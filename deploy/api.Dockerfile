# Build from the repository root: the lockfile covers every package.
FROM node:24-alpine AS base
COPY --from=ghcr.io/pnpm/pnpm:12.31.0-alpine /opt/pnpm /opt/pnpm
RUN ln -s /opt/pnpm/pnpm /usr/local/bin/pnpm
WORKDIR /src
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY packages/contracts/package.json packages/contracts/
COPY packages/typescript-config/package.json packages/typescript-config/

FROM base AS build
RUN --mount=type=cache,id=pnpm,target=/var/cache/pnpm \
    pnpm install --store-dir /var/cache/pnpm --frozen-lockfile --filter api...
COPY packages/typescript-config packages/typescript-config
COPY packages/contracts packages/contracts
COPY apps/api apps/api
RUN pnpm --filter api... build

FROM base AS prod
RUN --mount=type=cache,id=pnpm,target=/var/cache/pnpm \
    pnpm install --store-dir /var/cache/pnpm --frozen-lockfile --prod --filter api...
COPY --from=build /src/packages/contracts/dist packages/contracts/dist
COPY --from=build /src/apps/api/dist apps/api/dist
COPY apps/api/drizzle apps/api/drizzle

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=4100
# Name lookups share 4 threads by default. A few that hang would keep the API from its own database.
ENV UV_THREADPOOL_SIZE=32
COPY --from=prod /src ./
USER node
EXPOSE 4100
CMD ["node", "--enable-source-maps", "apps/api/dist/main.js"]
