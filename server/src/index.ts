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

export function createApp() {
  const app = express();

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

  server.listen(port, () => {
    logger.info(`server running on http://localhost:${port}`);
    logger.info(`WebSocket server listening on ws://localhost:${port}`);
  });

  const gracefulShutdown = async () => {
    server.close();
    await Promise.allSettled([shutdownTelemetry(), flushSentry()]);
    process.exit(0);
  };

  process.on("SIGINT", gracefulShutdown);
  process.on("SIGTERM", gracefulShutdown);
}