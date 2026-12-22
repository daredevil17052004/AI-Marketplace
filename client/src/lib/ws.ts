export function getWebSocketUrl(wsUrlOverride?: string, backendUrlOverride?: string): string {
  const configuredWs = wsUrlOverride?.trim() || process.env.NEXT_PUBLIC_WS_URL?.trim();
  if (configuredWs) {
    return configuredWs.replace(/\/+$/, "");
  }

  const configuredBackend =
    backendUrlOverride?.trim() ||
    process.env.NEXT_PUBLIC_BACKEND_URL?.trim() ||
    process.env.BACKEND_URL?.trim();
  if (configuredBackend) {
    return configuredBackend
      .replace(/\/+$/, "")
      .replace(/^https:/, "wss:")
      .replace(/^http:/, "ws:");
  }

  if (typeof window !== "undefined") {
    const isLocalHost =
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1";
    if (isLocalHost) {
      return `ws://${window.location.hostname}:4000`;
    }
    const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
    return `${proto}//${window.location.host}`;
  }

  return "ws://localhost:4000";
}
