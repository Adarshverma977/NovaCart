import Redis from "ioredis";
import { env } from "../../config/env.js";

const redisConnection = new Redis(env.REDIS_URL, {
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
  retryStrategy: (times) => Math.min(times * 500, 5000),
});

redisConnection.on("error", (error) => {
  console.error("BullMQ Redis connection error:", error.message);
});

export { redisConnection };
