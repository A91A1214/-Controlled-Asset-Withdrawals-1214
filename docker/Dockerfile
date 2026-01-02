FROM node:18-alpine

WORKDIR /app

# Install dependencies needed for node-gyp and other native modules
RUN apk add --no-cache python3 make g++

COPY package.json package-lock.json* ./
RUN npm install

COPY . .

# Ensure entrypoint is executable
RUN chmod +x ./docker/entrypoint.sh

EXPOSE 8545

CMD ["sh", "./docker/entrypoint.sh"]
