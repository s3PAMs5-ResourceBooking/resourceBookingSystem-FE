FROM node:24-bookworm-slim AS build

WORKDIR /app

COPY package.json package-lock.json ./

RUN npm ci

COPY . .

ARG VITE_OIDC_AUTHORITY=http://localhost:8180/realms/reservations
ARG VITE_OIDC_CLIENT_ID=reservation-frontend
ARG VITE_API_URL=http://localhost:8080

RUN npm run build

FROM nginx:stable-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80