# Image unique : API + écrans construits. Base du site réglable (VITE_BASE).
FROM node:20-slim AS construction
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY backend/package.json backend/package-lock.json backend/
RUN cd backend && npm ci --no-audit --no-fund
COPY frontend/package.json frontend/package-lock.json frontend/
RUN cd frontend && npm ci --no-audit --no-fund
COPY backend backend
COPY frontend frontend
ARG VITE_BASE=/rezo/
RUN cd frontend && VITE_BASE=$VITE_BASE npm run build
RUN cd backend && DATABASE_URL=postgresql://construction@localhost/construction npx prisma generate && npm run build

FROM node:20-slim
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/* \
 && useradd -u 10002 -r -M -s /usr/sbin/nologin rezo
WORKDIR /app/backend
COPY --from=construction /app/backend/node_modules node_modules
COPY --from=construction /app/backend/dist dist
COPY --from=construction /app/backend/prisma prisma
COPY --from=construction /app/backend/prisma.config.ts /app/backend/package.json ./
COPY --from=construction /app/frontend/dist /app/frontend/dist
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3100 STATIC_DIR=/app/frontend/dist TRUST_PROXY="loopback, uniquelocal" HOME=/tmp
USER 10002
EXPOSE 3100
# Applique les migrations en attente puis démarre l'API.
CMD ["sh", "-c", "./node_modules/.bin/prisma migrate deploy && exec node dist/index.js"]
