# Stage 1: Build
FROM node:20-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --legacy-peer-deps --ignore-scripts

COPY . .
RUN npm run build

# Stage 2: Production
FROM node:20-alpine AS runtime
WORKDIR /app

ENV NODE_ENV=production

COPY package.json package-lock.json ./
RUN npm ci --legacy-peer-deps --ignore-scripts --omit=dev

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/server.ts ./server.ts
COPY --from=builder /app/src/lib ./src/lib
COPY --from=builder /app/src/core/env.ts ./src/core/env.ts
COPY --from=builder /app/src/core/logger.ts ./src/core/logger.ts
COPY --from=builder /app/src/core/manifest ./src/core/manifest
COPY --from=builder /app/src/config ./src/config
COPY --from=builder /app/config ./config
COPY --from=builder /app/tsconfig.json ./tsconfig.json

EXPOSE 3000
CMD ["npx", "tsx", "server.ts"]
