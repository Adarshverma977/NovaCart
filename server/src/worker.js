import { emailWorker } from "./infrastructure/queues/workers/email.worker.js";
import logger from "./infrastructure/logging/logger.js";

emailWorker.on("ready", () => {
  logger.info("NovaCart email worker is ready");
});

const shutdownWorker = async (signal) => {
  logger.info(`${signal} received. Shutting down email worker...`);

  try {
    await emailWorker.close();
    logger.info("Email worker shut down successfully");
    process.exit(0);
  } catch (error) {
    logger.error("Email worker shutdown failed", {
      message: error.message,
    });

    process.exit(1);
  }
};

process.once("SIGINT", () => shutdownWorker("SIGINT"));
process.once("SIGTERM", () => shutdownWorker("SIGTERM"));
