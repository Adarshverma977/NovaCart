import Redis from "ioredis";
import { env } from "../../config/env.js";
import logger from "../logging/logger.js";

const redisConnection = new Redis(env.REDIS_URL, {
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
  retryStrategy: (times) => Math.min(times * 500, 5000),
});

redisConnection.on("connect", () => {
  logger.info("BullMQ Redis connection established");
});

redisConnection.on("ready", () => {
  logger.info("BullMQ Redis connection ready");
});

redisConnection.on("reconnecting", (delay) => {
  logger.warn("BullMQ Redis reconnecting", {
    retryDelay: delay,
  });
});

redisConnection.on("close", () => {
  logger.warn("BullMQ Redis connection closed");
});

redisConnection.on("end", () => {
  logger.error("BullMQ Redis connection ended");
});

redisConnection.on("error", (error) => {
  logger.error("BullMQ Redis connection error", {
    message: error.message,
    name: error.name,
  });
});

export { redisConnection };
