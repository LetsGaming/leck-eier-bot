# ---- Build: compile TypeScript to dist/ ----
FROM node:lts-slim AS build
WORKDIR /app

COPY package.json package-lock.json ./
# --ignore-scripts: tsc only needs type declarations, not better-sqlite3's
# compiled native addon, so skip building it in this throwaway stage.
RUN npm ci --ignore-scripts

COPY tsconfig.json ./
COPY contracts ./contracts
COPY src ./src
COPY scripts/copy-migrations.mjs ./scripts/copy-migrations.mjs
RUN npx tsc
# tsc only emits .js for .ts inputs and silently drops the generated Drizzle
# migration .sql/.json files — copy them into dist/db/migrations, same as
# `npm run build` does outside Docker. Without this, runMigrations() can't
# find its migrations folder and the app fails to start.
RUN node scripts/copy-migrations.mjs

# ---- Build: dashboard SPA (separate package.json, own deps/lockfile) ----
FROM node:lts-slim AS build-web
WORKDIR /app

COPY contracts ./contracts

WORKDIR /app/web
COPY web/package.json web/package-lock.json ./
RUN npm ci

COPY web ./
RUN npm run build

# ---- Runtime: production deps + compiled output only ----
FROM node:lts-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production

COPY package.json package-lock.json ./
# better-sqlite3 compiles a native addon at install time (node-gyp), which
# needs Python + a C++ toolchain — node:lts-slim has neither by default.
# Install them, run the install, then purge them in this same layer so the
# final image doesn't carry a permanent build toolchain just for this.
RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && npm ci --omit=dev \
  && apt-get purge -y --auto-remove python3 make g++ \
  && rm -rf /var/lib/apt/lists/*

RUN apt-get update \
  && apt-get upgrade -y --no-install-recommends \
  && rm -rf /var/lib/apt/lists/*

# The package manager CLIs are unused at runtime and bundle their own vulnerable dependencies.
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
    /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack

COPY --from=build /app/dist ./dist
COPY --from=build-web /app/web/dist ./web/dist

# .env, data/, and logs/ are provided at deploy time (see docker-compose.yml).
VOLUME ["/app/data", "/app/logs"]

# Only meaningful when the dashboard is enabled (WEB_ENABLED != "false") —
# see docs/DASHBOARD.md.
EXPOSE 3000

CMD ["node", "dist/index.js"]
