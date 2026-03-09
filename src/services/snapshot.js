const { spawn } = require("node:child_process");
const { fetchWithTimeout } = require("./http");

const createSnapshotPayload = ({ mimeType, base64Data }) => [
  {
    success: true,
    code: "SNAPSHOT_OK",
    message: "Snapshot fetched successfully",
    mimeType,
    fileName: "snapshot",
    data: base64Data,
    error: null,
  },
];

const getSnapshotFromHttp = async ({ url, timeoutMs }) => {
  const response = await fetchWithTimeout(url, {}, timeoutMs);
  if (!response.ok) {
    throw new Error(`Snapshot endpoint failed with ${response.status}`);
  }

  const contentType = response.headers.get("content-type") || "image/jpeg";
  const imageArrayBuffer = await response.arrayBuffer();
  const imageBase64 = Buffer.from(imageArrayBuffer).toString("base64");

  return createSnapshotPayload({
    mimeType: contentType,
    base64Data: imageBase64,
  });
};

const getSnapshotFromRtsp = async ({
  rtspUrl,
  timeoutMs,
  rtspTransport = "tcp",
}) =>
  new Promise((resolve, reject) => {
    const ffmpegArgs = [
      "-rtsp_transport",
      rtspTransport,
      "-i",
      rtspUrl,
      "-frames:v",
      "1",
      "-f",
      "image2pipe",
      "-vcodec",
      "mjpeg",
      "pipe:1",
    ];

    const child = spawn("ffmpeg", ffmpegArgs, {
      stdio: ["ignore", "pipe", "pipe"],
    });

    const stdoutChunks = [];
    const stderrChunks = [];
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      reject(new Error("RTSP snapshot timed out."));
    }, timeoutMs);

    child.stdout.on("data", (chunk) => {
      stdoutChunks.push(chunk);
    });

    child.stderr.on("data", (chunk) => {
      stderrChunks.push(chunk);
    });

    child.on("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });

    child.on("close", (code) => {
      clearTimeout(timer);
      if (code !== 0) {
        const stderrText = Buffer.concat(stderrChunks).toString("utf8");
        reject(
          new Error(
            `ffmpeg exited with ${code}${stderrText ? `: ${stderrText}` : ""}`,
          ),
        );
        return;
      }

      const imageBuffer = Buffer.concat(stdoutChunks);
      if (!imageBuffer.length) {
        reject(new Error("RTSP snapshot returned empty frame."));
        return;
      }

      resolve(
        createSnapshotPayload({
          mimeType: "image/jpeg",
          base64Data: imageBuffer.toString("base64"),
        }),
      );
    });
  });

module.exports = {
  getSnapshotFromHttp,
  getSnapshotFromRtsp,
};
