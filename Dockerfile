FROM node:20-slim AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# Backend origin, inlined into the bundle at build time. Required: an empty
# value would build a portal that calls its own (static) origin for /api.
ARG VITE_API_BASE_URL
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
RUN test -n "$VITE_API_BASE_URL" \
    || { echo "ERROR: build arg VITE_API_BASE_URL is required (e.g. https://api.saida.gov.lb)" >&2; exit 1; }

RUN npm run build

# Allow the API origin in the CSP connect-src.
RUN API_ORIGIN="$(printf '%s' "$VITE_API_BASE_URL" | sed -E 's#^(https?://[^/]+).*#\1#')" \
    && sed "s#__API_ORIGIN__#${API_ORIGIN}#" security-headers.conf > /app/security-headers.rendered.conf \
    && ! grep -q '__API_ORIGIN__' /app/security-headers.rendered.conf

FROM nginx:alpine

COPY --from=builder /app/dist /usr/share/nginx/html
COPY --from=builder /app/security-headers.rendered.conf /etc/nginx/snippets/security-headers.conf
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1/healthz || exit 1
