FROM node:22-slim AS front
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend ./
RUN npm run build

FROM node:22-slim
ENV NODE_ENV=production DATA_DIR=/donnees/data UPLOADS_DIR=/donnees/uploads
WORKDIR /app/backend
COPY backend/package*.json backend/.npmrc ./
RUN npm ci --omit=dev
COPY backend/src ./src
COPY --from=front /app/frontend/dist /app/frontend/dist
RUN mkdir -p /donnees/data /donnees/uploads && chown -R node:node /donnees
USER node
EXPOSE 4000
CMD ["node", "src/server.js"]
