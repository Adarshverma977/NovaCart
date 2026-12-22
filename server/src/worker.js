import { emailWorker } from "./infrastructure/queues/workers/email.worker.js";
import { imageCleanupWorker } from "./infrastructure/queues/workers/image-cleanup.worker.js";
import { redisConnection } from "./infrastructure/queues/redis.connection.js";
import logger from "./infrastructure/logging/logger.js";

emailWorker.on("ready", () => {
  logger.info("NovaCart email worker is ready");
});

imageCleanupWorker.on("ready", () => {
  logger.info("NovaCart image cleanup worker is ready");
});

const shutdownWorker = async (signal) => {
  logger.info(`${signal} received. Shutting down workers...`);

  try {
    await Promise.all([emailWorker.close(), imageCleanupWorker.close()]);

    await redisConnection.quit();

    logger.info("NovaCart workers and Redis connection shut down successfully");
    process.exit(0);
  } catch (error) {
    logger.error("Worker shutdown failed", {
      message: error.message,
    });

    process.exit(1);
  }
};

process.once("SIGINT", () => shutdownWorker("SIGINT"));
process.once("SIGTERM", () => shutdownWorker("SIGTERM"));
