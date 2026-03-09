const { fetchWithTimeout, parseJsonSafe } = require("./http");

const relayCommand = async ({
  url,
  timeoutMs,
  method = "POST",
  body,
  headers = {},
}) => {
  if (!url) {
    const error = new Error("Upstream URL is not configured.");
    error.status = 501;
    throw error;
  }

  const hasBody = body !== undefined && method !== "GET";
  const response = await fetchWithTimeout(
    url,
    {
      method,
      headers: {
        ...(hasBody ? { "Content-Type": "application/json" } : {}),
        ...headers,
      },
      ...(hasBody ? { body: JSON.stringify(body) } : {}),
    },
    timeoutMs,
  );

  const data = await parseJsonSafe(response);
  if (!response.ok) {
    const error = new Error(
      (data && data.message) || `Upstream command failed with ${response.status}`,
    );
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return {
    status: response.status,
    data,
  };
};

module.exports = {
  relayCommand,
};
