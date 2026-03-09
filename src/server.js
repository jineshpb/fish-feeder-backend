require("dotenv").config();
const express = require("express");
const cors = require("cors");
const config = require("./config");
const { relayCommand } = require("./services/commands");
const { getSnapshotFromHttp, getSnapshotFromRtsp } = require("./services/snapshot");

const app = express();

app.use(cors({ origin: config.corsOrigin }));
app.use(express.json({ limit: "1mb" }));

app.get("/health", (_req, res) => {
  res.json({
    success: true,
    service: "fish-feed-local-backend",
    status: "ok",
    time: new Date().toISOString(),
  });
});

const enforceApiKey = (req, res, next) => {
  if (!config.apiKey) return next();

  const incoming = req.header("x-api-key");
  if (incoming !== config.apiKey) {
    res.status(401).json({
      success: false,
      code: "UNAUTHORIZED",
      message: "Invalid API key",
    });
    return;
  }

  next();
};

app.use("/webhook", enforceApiKey);

const sendActionResponse = async (
  res,
  actionName,
  url,
  payload,
  method = "POST",
) => {
  try {
    const result = await relayCommand({
      url,
      timeoutMs: config.requestTimeoutMs,
      method,
      body: payload,
    });

    res.json({
      success: true,
      code: `${actionName.toUpperCase()}_OK`,
      message: `${actionName} command forwarded`,
      data: {
        upstreamStatus: result.status,
        upstreamData: result.data,
      },
      error: null,
    });
  } catch (error) {
    res.status(error.status || 500).json({
      success: false,
      code: `${actionName.toUpperCase()}_FAILED`,
      message: error.message || `${actionName} command failed`,
      data: error.data || null,
      error: error.message || "Unknown error",
    });
  }
};

app.post("/webhook/fish/feed", async (req, res) => {
  await sendActionResponse(res, "feed", config.feedUrl, req.body);
});

app.post("/webhook/fish/led", async (req, res) => {
  await sendActionResponse(res, "led", config.ledUrl, req.body);
});

app.get("/webhook/fish/status", async (_req, res) => {
  await sendActionResponse(
    res,
    "status",
    config.statusUrl,
    undefined,
    "GET",
  );
});

app.post("/webhook/fish/camera-toggle", async (req, res) => {
  await sendActionResponse(
    res,
    "camera_toggle",
    config.cameraToggleUrl,
    req.body,
  );
});

app.get("/webhook/fish/snapshot", async (_req, res) => {
  try {
    if (config.snapshotHttpUrl) {
      const payload = await getSnapshotFromHttp({
        url: config.snapshotHttpUrl,
        timeoutMs: config.requestTimeoutMs,
      });
      res.json(payload);
      return;
    }

    if (config.enableRtspSnapshotFallback && config.rtspStreamUrl) {
      const payload = await getSnapshotFromRtsp({
        rtspUrl: config.rtspStreamUrl,
        timeoutMs: config.requestTimeoutMs,
        rtspTransport: config.rtspTransport,
      });
      res.json(payload);
      return;
    }

    res.status(501).json([
      {
        success: false,
        code: "SNAPSHOT_NOT_CONFIGURED",
        message:
          "Configure SNAPSHOT_HTTP_URL or enable RTSP snapshot fallback in backend .env",
        mimeType: null,
        fileName: null,
        data: null,
        error: "Snapshot source is not configured",
      },
    ]);
  } catch (error) {
    res.status(500).json([
      {
        success: false,
        code: "SNAPSHOT_FAILED",
        message: "Failed to fetch snapshot",
        mimeType: null,
        fileName: null,
        data: null,
        error: error.message || "Unknown error",
      },
    ]);
  }
});

app.use((error, _req, res, _next) => {
  res.status(500).json({
    success: false,
    code: "INTERNAL_ERROR",
    message: error.message || "Unhandled server error",
  });
});

app.listen(config.port, () => {
  console.log(
    `fish-feed-local-backend listening on http://0.0.0.0:${config.port}`,
  );
});
