# Builds the stdio bridge. It lists the tools without a key; tool calls need
# PROFILE_STRENGTH_API_KEY or APIFY_TOKEN in the environment.
FROM node:24-alpine
WORKDIR /app
COPY package.json package-lock.json tsconfig.json ./
COPY src ./src
RUN npm ci --ignore-scripts && npx tsc && npm prune --omit=dev
ENTRYPOINT ["node", "dist/index.js"]
