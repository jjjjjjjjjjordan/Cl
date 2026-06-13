# Backend API container (Node + Express + SQLite)
# NOTE: build context is the PROJECT ROOT (see docker-compose.yml) so we can
# copy both the backend source and the shared data/brokers.json seed file.
FROM node:20-bookworm-slim

# better-sqlite3 ships prebuilt binaries, but include build tools so it also
# compiles cleanly on architectures without a prebuild (e.g. some ARM hosts).
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 make g++ \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY backend/package.json backend/package-lock.json* ./
RUN npm install --omit=dev

COPY backend/src ./src
COPY data/brokers.json ./data/brokers.json

# Defaults point at the locations docker-compose mounts.
ENV NODE_ENV=production \
    PORT=4000 \
    CONFIG_PATH=/config/config.yaml \
    BROKERS_PATH=/app/data/brokers.json \
    DB_PATH=/data/tracker.db \
    SCREENSHOT_DIR=/data/screenshots \
    LINK_REPORT_PATH=/data/link-check-report.json

EXPOSE 4000
CMD ["node", "src/index.js"]
