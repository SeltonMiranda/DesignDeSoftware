# Compila o front-end com Vite
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json vite.config.ts index.html ./
COPY src ./src
RUN npm run build

# Serve os arquivos estáticos com nginx e repassa /api ao servidor
FROM nginx:1.29-alpine AS runtime
# O nginx substitui ${SERVER_HOST} e ${SERVER_PORT} neste modelo ao iniciar
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
