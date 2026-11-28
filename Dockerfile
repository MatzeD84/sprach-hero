FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY server.mjs ./
COPY db ./db
COPY scripts ./scripts
COPY public ./public
USER node
EXPOSE 3000
CMD ["node", "server.mjs"]
