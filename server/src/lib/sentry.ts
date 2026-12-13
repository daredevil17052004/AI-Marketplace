import * as Sentry from "@sentry/node";

let initialized = false;

export function initSentry(serviceName = "ai-marketplace-api"): void {
  if (initialized) return;

  const dsn = process.env.SENTRY_DSN;
  const enabled = Boolean(dsn) && process.env.NODE_ENV !== "test";

  Sentry.init({
    dsn: dsn || undefined,
    enabled,
    environment: process.env.NODE_ENV || "development",
    serverName: serviceName,
    tracesSampleRate: Number(process.env.SENTRY_TRACES_SAMPLE_RATE ?? 0.2),
  });

  initialized = true;
}

export function captureException(
  err: unknown,
  context?: Record<string, unknown>
): void {
  if (!process.env.SENTRY_DSN || process.env.NODE_ENV === "test") {
    return;
  }

  Sentry.withScope((scope) => {
    if (context) {
      scope.setExtras(context);
    }
    Sentry.captureException(err);
  });
}

export async function flushSentry(timeoutMs = 2000): Promise<void> {
  if (!initialized) return;
  await Sentry.close(timeoutMs);
}

export { Sentry };
