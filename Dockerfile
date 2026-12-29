# Local/demo images only (ADR-010). Targets: `api` and `web` for Docker Compose; `cloud`, the last
# and therefore the default one, is both in one container for a free demo host (CR-008).

FROM node:22-bookworm-slim AS build
WORKDIR /repo
RUN npm install --global pnpm@9.15.4
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm build && pnpm --filter api deploy --prod /out/api

FROM node:22-bookworm-slim AS api
ENV NODE_ENV=production
# Same layout as the repository: the API finds its contract file relative to its own code.
WORKDIR /app/apps/api
COPY --from=build /out/api ./
COPY --from=build /repo/apps/api/dist ./dist
COPY --from=build /repo/apps/api/migrations ./migrations
COPY --from=build /repo/docs/03-technical-planning/api /app/docs/03-technical-planning/api
USER node
EXPOSE 3000
CMD ["node", "dist/server.js"]

FROM nginx:1.27-alpine AS web
RUN apk add --no-cache openssl
COPY deploy/nginx.conf.template deploy/redirect.conf.template /etc/nginx/templates/
COPY deploy/entry-compose.conf /etc/nginx/entry.conf
COPY deploy/certificate.sh /docker-entrypoint.d/10-certificate.sh
COPY deploy/map-hosts.envsh /docker-entrypoint.d/15-map-hosts.envsh
# A Windows checkout may have changed line endings and lost the executable bit.
RUN rm /etc/nginx/conf.d/default.conf \
  && sed -i 's/\r$//' /docker-entrypoint.d/1*.*sh && chmod +x /docker-entrypoint.d/1*.*sh
COPY --from=build /repo/apps/web/dist /usr/share/nginx/html
ENV API_URL=http://api:3000
EXPOSE 80 443

FROM api AS cloud
USER root
RUN apt-get update && apt-get install -y --no-install-recommends nginx-light \
  && rm -rf /var/lib/apt/lists/* && mkdir -p /etc/nginx/conf.d && chown node /etc/nginx/conf.d
COPY deploy/nginx.conf.template deploy/map-hosts.envsh deploy/cloud-start.sh /opt/deploy/
COPY deploy/cloud-nginx.conf /etc/nginx/nginx.conf
COPY deploy/entry-cloud.conf /etc/nginx/entry.conf
COPY --from=build /repo/apps/web/dist /usr/share/nginx/html
RUN sed -i 's/\r$//' /opt/deploy/*
USER node
EXPOSE 10000
CMD ["sh", "/opt/deploy/cloud-start.sh"]
