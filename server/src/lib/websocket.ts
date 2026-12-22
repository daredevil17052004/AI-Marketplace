import { WebSocketServer, WebSocket } from "ws";
import { IncomingMessage } from "http";
import { Server } from "http";
import { subscriber, getUserChannel } from "./pubsub.js";
import { verifyAccessToken } from "./tokens.js";

const userConnections = new Map<string, Set<WebSocket>>();

function isAllowedWsOrigin(origin?: string): boolean {
  if (!origin) return true;

  const normalized = origin.replace(/\/+$/, "");
  const configuredOrigins = (process.env.FRONTEND_URL || "")
    .split(",")
    .map((o) => o.trim().replace(/\/+$/, ""))
    .filter(Boolean);

  const allowedOrigins = new Set([
    "http://localhost:3000",
    "http://localhost:4000",
    "https://ai-marketplace-frontend-ten.vercel.app",
    ...configuredOrigins,
  ]);

  if (allowedOrigins.has(normalized)) {
    return true;
  }

  return /^https:\/\/ai-marketplace-frontend[a-z0-9-]*\.vercel\.app$/.test(normalized);
}

export function initWebSocketServer(server: Server): void {
  const wss = new WebSocketServer({
    server,
    verifyClient: (info: { origin: string; secure: boolean; req: IncomingMessage }) => {
      return isAllowedWsOrigin(info.origin);
    },
  });

  wss.on("connection", async (ws: WebSocket, req: IncomingMessage) => {
    // Client connects as: ws://localhost:4000?token=xxx or wss://<backend>?token=xxx
    let token: string | null = null;
    try {
      const url = new URL(req.url || "/", "http://localhost");
      token = url.searchParams.get("token");
    } catch {
      ws.close(1008, "Invalid connection URL");
      return;
    }

    if (!token) {
      ws.close(1008, "No token provided");
      return;
    }

    // verify token
    let userId: string;
    try {
      const payload = verifyAccessToken(token);
      userId = payload.userId;
    } catch {
      ws.close(1008, "Invalid token");
      return;
    }

    // register this connection
    if (!userConnections.has(userId)) {
      userConnections.set(userId, new Set());
    }
    userConnections.get(userId)!.add(ws);

    // subscribe to this user's Redis channel
    const channel = getUserChannel(userId);
    await subscriber.subscribe(channel);

    // clean up on disconnect
    ws.on("close", async () => {
      userConnections.get(userId)?.delete(ws);
      if (userConnections.get(userId)?.size === 0) {
        userConnections.delete(userId);
        await subscriber.unsubscribe(channel);
      }
    });
  });

  // when Redis publishes a message, forward to the right user's WS
  subscriber.on("message", (channel, message) => {
    // Extract userId from channel name "job:events:{userId}"
    const userId = channel.split(":")[2];

    const connections = userConnections.get(userId);
    if (!connections) return;

    // Send to ALL connections for this user (multiple tabs)
    connections.forEach((ws) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(message);
      }
    });
  });
}