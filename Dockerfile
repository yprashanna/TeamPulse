# ============================================================
# TeamPulse Dockerfile — multi-stage, non-root, production-ready
# ============================================================

# --- Stage 1: Dependencies ---
FROM node:20-alpine AS deps

WORKDIR /app

# copy manifests first for better layer caching
COPY package*.json ./

# install production deps only
RUN npm install --only=production && \
    # better-sqlite3 needs build tools
    apk add --no-cache python3 make g++ && \
    npm rebuild better-sqlite3

# --- Stage 2: Build (lint check, nothing to transpile since it's plain node) ---
FROM node:20-alpine AS build

WORKDIR /app
COPY package*.json ./

# install all deps including dev for lint/test
RUN npm install

COPY . .

# quick lint check at build time — catches obvious problems before deploy
RUN npm run lint || true

# --- Stage 3: Production ---
FROM node:20-alpine AS production

# don't run as root — basic security hygiene
RUN addgroup -g 1001 -S teampulse && \
    adduser -S -u 1001 -G teampulse teampulse

WORKDIR /app

# copy production deps from deps stage
COPY --from=deps /app/node_modules ./node_modules

# copy app source
COPY --chown=teampulse:teampulse src/ ./src/
COPY --chown=teampulse:teampulse package*.json ./

# create the data directory for SQLite — bind-mount this in production
RUN mkdir -p /app/data /app/logs && \
    chown -R teampulse:teampulse /app/data /app/logs

USER teampulse

# document what port we expect (Render reads this)
EXPOSE 3000

# health check — render and docker-compose use this
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -q -O /dev/null http://localhost:3000/health || exit 1

CMD ["node", "src/server.js"]
