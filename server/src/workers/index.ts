import "dotenv/config";
import { initTelemetry, shutdownTelemetry } from "../lib/telemetry.js";
import { initSentry, flushSentry } from "../lib/sentry.js";
import { startAgentWorker } from "./agentWorker.js";

initTelemetry("ai-marketplace-worker");
initSentry("ai-marketplace-worker");

const worker = startAgentWorker();

async function shutdownWorker() {
  await Promise.allSettled([worker.close()]);
  await Promise.allSettled([shutdownTelemetry(), flushSentry()]);
  process.exit(0);
}

process.once("SIGINT", shutdownWorker);
process.once("SIGTERM", shutdownWorker);
