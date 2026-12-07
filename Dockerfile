# Image de l'application Cheminement (serveur Express + interface React compilée).
# Construite par `docker compose up --build` (voir README).

# Étape 1 : compiler l'interface React
FROM node:22-alpine AS client
WORKDIR /app/client
COPY client/package.json client/package-lock.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

# Étape 2 : serveur Node, avec les dépendances de test pour `npm test` dans le conteneur
FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY vitest.config.js ./
COPY serveur/ ./serveur/
COPY --from=client /app/client/dist ./client/dist
ENV PORT=3000
EXPOSE 3000
CMD ["npm", "start"]
