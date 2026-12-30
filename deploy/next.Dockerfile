# Builds the web or the admin app, from the repository root: the lockfile covers every package.
ARG APP

FROM node:24-alpine AS build
ARG APP
COPY --from=ghcr.io/pnpm/pnpm:12.31.0-alpine /opt/pnpm /opt/pnpm
RUN ln -s /opt/pnpm/pnpm /usr/local/bin/pnpm
WORKDIR /src
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/$APP/package.json apps/$APP/
COPY packages/app/package.json packages/app/
COPY packages/contracts/package.json packages/contracts/
COPY packages/typescript-config/package.json packages/typescript-config/
COPY packages/ui/package.json packages/ui/
RUN --mount=type=cache,id=pnpm,target=/var/cache/pnpm \
    pnpm install --store-dir /var/cache/pnpm --frozen-lockfile --filter $APP...
COPY packages packages
COPY apps/$APP apps/$APP
RUN pnpm --filter $APP... build

FROM node:24-alpine
ARG APP
WORKDIR /app
ENV APP=$APP NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build /src/apps/$APP/.next/standalone ./
COPY --from=build /src/apps/$APP/.next/static apps/$APP/.next/static
USER node
EXPOSE 3000
CMD ["sh", "-c", "exec node apps/$APP/server.js"]
