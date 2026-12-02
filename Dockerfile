# syntax=docker/dockerfile:1

# ---------------------------------------------------------------------------
# Estágio 1 — build do bundle estático (Vite + TypeScript)
# ---------------------------------------------------------------------------
FROM node:22-alpine AS build

WORKDIR /app

# VITE_API_URL vazio (padrão) => o SPA chama o mesmo host/porta que o serviu.
# O proxy (Caddy) encaminha /api/*, /openapi/* e /health* para o container da API.
# Se algum dia o frontend for servido em outro domínio, passe
#   --build-arg VITE_API_URL=https://api.exemplo.com
ARG VITE_API_URL=""
ENV VITE_API_URL=${VITE_API_URL} \
    CI=true

# Camada de dependências: separada do código para aproveitar cache de build.
COPY package.json package-lock.json ./
RUN npm ci

# Código-fonte (node_modules/dist/.env* ficam fora via .dockerignore).
COPY . .

# `npm run build` = `tsc -b && vite build`; falha o build em erro de tipo.
RUN npm run build

# ---------------------------------------------------------------------------
# Estágio 2 — servidor estático (nginx) com fallback de SPA
# ---------------------------------------------------------------------------
FROM nginx:1.27-alpine AS runtime

# Configuração própria (remove o site padrão da imagem).
RUN rm -f /etc/nginx/conf.d/default.conf
COPY nginx.conf /etc/nginx/conf.d/app.conf

COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

# O compose faz o healthcheck via `wget`, disponível no busybox do Alpine.
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD wget --quiet --spider http://127.0.0.1/healthz || exit 1
