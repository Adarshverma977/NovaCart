import { createClient } from "redis";
import { env } from "../../config/env.js";
import logger from "../logging/logger.js";

export const redisClient = createClient({
  url: env.REDIS_URL,
  socket: {
    reconnectStrategy: (retries) => {
      if (retries > 10) {
        return new Error("Redis reconnection limit exceeded");
      }

      return Math.min(retries * 500, 5000);
    },
  },
});

redisClient.on("connect", () => {
  logger.info("Redis connection established");
});

redisClient.on("ready", () => {
  logger.info("Redis client is ready");
});

redisClient.on("error", (error) => {
  logger.error("Redis client error", {
    message: error.message,
  });
});

redisClient.on("reconnecting", () => {
  logger.warn("Redis reconnecting");
});

export const connectRedis = async () => {
  if (!redisClient.isOpen) {
    await redisClient.connect();
  }
};

export const disconnectRedis = async () => {
  if (redisClient.isOpen) {
    await redisClient.quit();
    logger.info("Redis connection closed");
  }
};
