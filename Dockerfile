# Pengembangan lokal dan pratinjau hasil build Pages.
FROM node:22-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM deps AS build
COPY . .
RUN --mount=type=secret,id=strapi,target=/app/.env.local,required=true npm run build

FROM node:22-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates \
    && rm -rf /var/lib/apt/lists/*
COPY --from=build /app/package.json /app/wrangler.jsonc ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/out ./out
RUN mkdir -p /app/node_modules/.mf \
    && chown node:node /app /app/node_modules/.mf
USER node
EXPOSE 3000
CMD ["npm", "start", "--", "--ip", "0.0.0.0"]
