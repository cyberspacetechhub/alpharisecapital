const PING_URL = `${import.meta.env.VITE_API_URL || "http://localhost:5000/api"}/health`;
const INTERVAL_MS = 2 * 60 * 60 * 1000; // 2 hours

export const pingServer = () =>
  fetch(PING_URL, { method: "GET" }).catch(() => {/* silent */});

export const startKeepAlive = () => {
  pingServer();
  setInterval(pingServer, INTERVAL_MS);
};
