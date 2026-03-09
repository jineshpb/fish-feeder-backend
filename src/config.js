const parseBool = (value, fallback = false) => {
  if (value === undefined) return fallback;
  return ["1", "true", "yes", "on"].includes(String(value).toLowerCase());
};

const parseNumber = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

module.exports = {
  port: parseNumber(process.env.PORT, 8787),
  apiKey: process.env.API_KEY || "",
  corsOrigin: process.env.CORS_ORIGIN || "*",
  requestTimeoutMs: parseNumber(process.env.REQUEST_TIMEOUT_MS, 8000),
  feedUrl: process.env.DEVICE_FEED_URL || "",
  ledUrl: process.env.DEVICE_LED_URL || "",
  statusUrl: process.env.DEVICE_STATUS_URL || "",
  cameraToggleUrl: process.env.DEVICE_CAMERA_TOGGLE_URL || "",
  snapshotHttpUrl: process.env.SNAPSHOT_HTTP_URL || "",
  rtspStreamUrl: process.env.RTSP_STREAM_URL || "",
  enableRtspSnapshotFallback: parseBool(
    process.env.ENABLE_RTSP_SNAPSHOT_FALLBACK,
    false,
  ),
  rtspTransport: process.env.RTSP_TRANSPORT || "tcp",
};
