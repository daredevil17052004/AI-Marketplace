import { Redis } from "ioredis";
import logger from "./logger.js";

export const redisConnection = new Redis(process.env.REDIS_URL!, {
  maxRetriesPerRequest: null,
});

redisConnection.on("error", (err) => {
  logger.error({ err }, "Redis connection error");
});