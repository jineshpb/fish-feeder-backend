FROM node:20-alpine

WORKDIR /app

# ffmpeg is used only when ENABLE_RTSP_SNAPSHOT_FALLBACK=true
RUN apk add --no-cache ffmpeg

COPY package.json package-lock.json* ./
RUN npm install --omit=dev

COPY src ./src
COPY .env.example ./.env.example

EXPOSE 8787

CMD ["npm", "start"]
