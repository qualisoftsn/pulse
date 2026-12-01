FROM node:18-alpine

WORKDIR /app

# Copier les fichiers de dépendances
COPY package*.json ./

# Installer les dépendances (y compris les devDependencies pour nodemon en dev)
RUN npm install

# Copier le reste du code source
COPY . .

# Exposer le port
EXPOSE 9100

# Commande de démarrage
CMD ["npm", "start"]
