FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0

COPY package.json package-lock.json ./
COPY scripts/firebase.cjs ./scripts/
RUN npm ci --omit=dev

COPY . .
USER node
CMD ["node", "server.cjs"]
