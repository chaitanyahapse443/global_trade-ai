# =============================================================================
# NBK GlobalTrade.ai — Core API Production-Oriented Multi-Stage Container
# Builds @nbk/contracts + @nbk/api + Prisma Client from monorepo root.
# Build command: docker build -f apps/api/Dockerfile -t nbk-globaltrade-api .
# =============================================================================

FROM node:22-slim AS builder
WORKDIR /app

# OpenSSL is required by Prisma Client query engine
RUN apt-get update -y && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*

# Copy workspace manifests & lockfile first for layer caching
COPY package.json package-lock.json tsconfig.base.json ./
COPY packages/contracts/package.json ./packages/contracts/
COPY apps/api/package.json ./apps/api/
COPY prisma ./prisma/
COPY infra/postgres/certs/prod-ca-2021.crt ./infra/postgres/certs/prod-ca-2021.crt

RUN npm ci --no-audit --no-fund --fetch-retries=5 --fetch-retry-mintimeout=10000 --fetch-retry-maxtimeout=60000

# Copy application source
COPY packages/contracts ./packages/contracts
COPY apps/api ./apps/api

RUN npm run prisma:generate && npm run build

FROM node:22-slim AS runtime
WORKDIR /app
ENV NODE_ENV=staging
ENV API_HOST=0.0.0.0

RUN apt-get update -y && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*

# Copy built artifacts and node_modules (preserves exact workspace hoisting & Prisma engine)
COPY --from=builder --chown=node:node /app/package.json /app/package-lock.json ./
COPY --from=builder --chown=node:node /app/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/packages/contracts/package.json ./packages/contracts/
COPY --from=builder --chown=node:node /app/packages/contracts/dist ./packages/contracts/dist
COPY --from=builder --chown=node:node /app/apps/api/package.json ./apps/api/
COPY --from=builder --chown=node:node /app/apps/api/dist ./apps/api/dist
COPY --from=builder --chown=node:node /app/apps/api/node_modules ./apps/api/node_modules
COPY --from=builder --chown=node:node /app/prisma ./prisma
COPY --from=builder --chown=node:node /app/infra/postgres/certs/prod-ca-2021.crt ./infra/postgres/certs/prod-ca-2021.crt
COPY --from=builder /app/infra/postgres/certs/prod-ca-2021.crt /usr/local/share/ca-certificates/supabase-prod-ca-2021.crt
RUN update-ca-certificates

ENV NODE_EXTRA_CA_CERTS=/app/infra/postgres/certs/prod-ca-2021.crt

USER node
EXPOSE 3000

CMD ["node", "apps/api/dist/main.js"]
