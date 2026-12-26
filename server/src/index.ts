import "dotenv/config";
import { initTelemetry, getActiveTraceContext, shutdownTelemetry } from "./lib/telemetry.js";
import { initSentry, captureException, flushSentry, Sentry } from "./lib/sentry.js";

initTelemetry("ai-marketplace-api");
initSentry("ai-marketplace-api");

import express, { Request, Response, NextFunction } from "express";
import authRoutes from './routes/auth.js';
import agentRoutes from "./routes/agents.js";
import jobRoutes from "./routes/jobs.js";
import creditRoutes from "./routes/credits.js";
import adminRoutes from "./routes/admin.js";
import { AppError } from './lib/errors.js';
import { ZodError } from 'zod';
import { createServer } from "http";
import { initWebSocketServer } from "./lib/websocket.js";
import logger from "./lib/logger.js";
import { rateLimiter } from "./middleware/rateLimiter.js";
import { startAgentWorker } from "./workers/agentWorker.js";

function isAllowedOrigin(origin?: string): boolean {
  if (!origin) return false;
  const normalized = origin.replace(/\/+$/, "");
  const configured = (process.env.FRONTEND_URL || "")
    .split(",")
    .map((o) => o.trim().replace(/\/+$/, ""))
    .filter(Boolean);

  const allowed = new Set([
    "http://localhost:3000",
    "http://localhost:4000",
    "https://ai-marketplace-frontend-ten.vercel.app",
    ...configured,
  ]);

  if (allowed.has(normalized)) return true;
  return /^https:\/\/ai-marketplace-frontend[a-z0-9-]*\.vercel\.app$/.test(normalized);
}

export function createApp() {
  const app = express();

  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin && isAllowedOrigin(origin)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Vary", "Origin");
      res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
      res.setHeader("Access-Control-Allow-Headers", "Content-Type,Authorization");
      res.setHeader("Access-Control-Max-Age", "86400");
    }
    if (req.method === "OPTIONS") {
      res.status(204).end();
      return;
    }
    next();
  });

  app.use(express.json({
    verify: (req : any, _res, buf) =>{
      req.rawBody = buf
    }
  }));

  // --- Global Request Logger (with OpenTelemetry trace correlation) ---
  app.use((req, res, next) => {
    const start = Date.now();

    res.on('finish', () => {
      const durationMs = Date.now() - start;
      logger.info({
        method: req.method,
        path: req.originalUrl,
        statusCode: res.statusCode,
        durationMs,
        userId: (req as Request & { user?: { userId: string } }).user?.userId,
        ...getActiveTraceContext(),
      }, 'HTTP Request');
    });

    next();
  });

  app.use("/api/auth", authRoutes);
  app.use("/api/agents", rateLimiter('agents_api', 60, 60), agentRoutes);
  app.use("/api/jobs", rateLimiter('jobs_api', 10, 60), jobRoutes);
  app.use("/api/credits", rateLimiter('credits_api', 30, 60), creditRoutes);
  app.use("/api/admin", adminRoutes);

  app.get("/health", (_req, res) => {
      res.status(200).json({ ok: true });
  });

  app.get("/api/health", (_req, res) => {
      res.status(200).json({ ok: true });
  });

  app.use("/api", (_req, res) => {
      res.status(404).json({ error: "API route not found" });
  });

  Sentry.setupExpressErrorHandler(app);

  app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof AppError) {
      if (err.statusCode >= 500) {
        captureException(err, { method: req.method, path: req.originalUrl });
      }
      res.status(err.statusCode).json({ error: err.message });
      return;
    }
    if (err instanceof ZodError) {
      res.status(400).json({ error: err.issues.map((i) => i.message).join(", ") });
      return;
    }
    captureException(err, { method: req.method, path: req.originalUrl });
    logger.error({ err, ...getActiveTraceContext() }, "Unexpected error");
    res.status(500).json({ error: "Internal server error" });
  });

  return app;
}

if (process.env.NODE_ENV !== "test") {
  const app = createApp();
  const port = Number(process.env.PORT ?? 4000);
  const server = createServer(app);
  initWebSocketServer(server);
  const worker = process.argv.includes("--with-worker") ? startAgentWorker() : undefined;

  server.listen(port, () => {
    logger.info(`server running on http://localhost:${port}`);
    logger.info(`WebSocket server listening on ws://localhost:${port}`);
  });

  const gracefulShutdown = async () => {
    server.close();
    await Promise.allSettled(worker ? [worker.close()] : []);
    await Promise.allSettled([shutdownTelemetry(), flushSentry()]);
    process.exit(0);
  };

  process.once("SIGINT", gracefulShutdown);
  process.once("SIGTERM", gracefulShutdown);
}
