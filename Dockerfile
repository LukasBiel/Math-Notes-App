# --- build frontendu ---
FROM node:24-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npx vite build

# --- serwer (Hono + Postgres), serwuje też frontend z /dist ---
FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
COPY package*.json ./
RUN npm ci --omit=dev
COPY --from=build /app/dist ./dist
COPY server ./server
COPY games ./games
EXPOSE 3000
CMD ["node", "server/index.ts"]
