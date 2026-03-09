# Fish Feed Local Backend

Dedicated Node backend for the Expo fish feeder app, designed to run on your local network (Docker/Coolify friendly).

## What It Replaces

This backend replaces the n8n webhook layer and exposes the same route shape your app already expects:

- `POST /webhook/fish/feed`
- `POST /webhook/fish/led`
- `GET /webhook/fish/status`
- `POST /webhook/fish/camera-toggle`
- `GET /webhook/fish/snapshot`

Also includes:

- `GET /health`

## 1) Configure Environment

Copy `.env.example` to `.env` and set values:

- `API_KEY` should match `EXPO_PUBLIC_N8N_API_KEY` in your Expo app.
- `DEVICE_*_URL` should point to your real hardware control endpoints.
- `DEVICE_STATUS_URL` should point to a readable device status endpoint.
- `SNAPSHOT_HTTP_URL` should point to a JPEG snapshot URL if available.
- If snapshot HTTP URL does not exist, enable RTSP fallback:
  - `ENABLE_RTSP_SNAPSHOT_FALLBACK=true`
  - `RTSP_STREAM_URL=rtsp://...`

## 2) Run Locally

```bash
npm install
npm run dev
```

Server starts on `http://0.0.0.0:8787` by default.

## 3) Run with Docker

```bash
docker build -t fish-feed-local-backend .
docker run --env-file .env -p 8787:8787 fish-feed-local-backend
```

## 4) Run with Docker Compose

```bash
docker compose up -d --build
docker compose logs -f
```

Stop:

```bash
docker compose down
```

## 5) Deploy in Coolify

- Recommended: use `local-backend/docker-compose.yml` as a Docker Compose service.
- If using Dockerfile mode:
  - Root directory: `local-backend`
  - Dockerfile path: `local-backend/Dockerfile`
  - Port expose: `8787`
- Add all `.env` keys in Coolify environment settings.

## 6) Point Expo App to This Backend

In Expo `.env`, set:

```env
EXPO_PUBLIC_N8N_BASE_URL=https://<your-cloud-n8n-domain>
EXPO_PUBLIC_NODE_BACKEND_BASE_URL=http://<backend-lan-ip>:8787
EXPO_PUBLIC_N8N_API_KEY=<same API_KEY as backend>
EXPO_PUBLIC_API_TARGET=backend
```

Keep `EXPO_PUBLIC_N8N_BASE_URL` pointed at your cloud n8n as backup, and use `EXPO_PUBLIC_NODE_BACKEND_BASE_URL` + `EXPO_PUBLIC_API_TARGET=backend` for the dedicated Node backend.

No app path changes needed because backend serves `/webhook/fish/*`.
