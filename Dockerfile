# La página ya compilada, servida por Caddy, que además pone el HTTPS y pasa /api a la API.
FROM node:24-alpine AS builder
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# La página usa la API de su misma dirección, aunque el .env diga otra cosa.
ENV VITE_API_URL=/api
RUN npm run build

FROM caddy:2-alpine
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=builder /app/dist /srv
