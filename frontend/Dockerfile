
# Image Node.js
FROM node:22-alpine

# Répertoire de travail
WORKDIR /app

# Copier les fichiers de dépendances
COPY package*.json ./

# Installer les dépendances
RUN npm ci

# Copier le code source
COPY . .

# Port utilisé par Next.js
EXPOSE 3000

# Démarrer Next.js en mode développement
CMD ["npm", "run", "dev", "--", "--hostname", "0.0.0.0"]
