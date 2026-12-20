FROM node:22.23.4-alpine AS deps
WORKDIR /app
ENV ASTRO_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci && sha256sum package-lock.json | awk '{print $1}' > node_modules/.lock.sha256

FROM node:22.23.4-alpine AS app
WORKDIR /app
ENV ASTRO_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/package.json /app/package-lock.json ./
COPY docker/entrypoint.sh /usr/local/bin/entrypoint.sh
RUN chmod +x /usr/local/bin/entrypoint.sh
COPY . .
ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]

FROM node:22.23.4-bookworm-slim AS lighthouse
WORKDIR /app
ENV CHROME_PATH=/usr/bin/chromium
ENV ASTRO_TELEMETRY_DISABLED=1
RUN apt-get update \
  && apt-get install -y --no-install-recommends chromium ca-certificates fonts-liberation \
  && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
RUN npm ci && sha256sum package-lock.json | awk '{print $1}' > node_modules/.lock.sha256
COPY docker/entrypoint.sh /usr/local/bin/entrypoint.sh
RUN chmod +x /usr/local/bin/entrypoint.sh
ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
