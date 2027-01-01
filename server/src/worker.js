import { emailWorker } from "./infrastructure/queues/workers/email.worker.js";
import { imageCleanupWorker } from "./infrastructure/queues/workers/image-cleanup.worker.js";
import {
  paymentReconciliationWorker,
  paymentWebhookRecoveryWorker,
} from "./infrastructure/queues/workers/payment-reconciliation.worker.js";
import {
  schedulePaymentReconciliation,
  schedulePaymentWebhookRecovery,
  schedulePaymentInitializationRecovery,
} from "./infrastructure/queues/payment-reconciliation.producer.js";
import { redisConnection } from "./infrastructure/queues/redis.connection.js";
import logger from "./infrastructure/logging/logger.js";

emailWorker.on("ready", () => {
  logger.info("NovaCart email worker is ready");
});

imageCleanupWorker.on("ready", () => {
  logger.info("NovaCart image cleanup worker is ready");
});

paymentReconciliationWorker.on("ready", async () => {
  logger.info("NovaCart payment reconciliation worker is ready");

  try {
    const result = await schedulePaymentReconciliation(60000);

    logger.info("Payment reconciliation schedule registered", result);
  } catch (error) {
    logger.error("Payment reconciliation schedule registration failed", {
      message: error.message,
    });
  }

  try {
    const result = await schedulePaymentInitializationRecovery(60000);

    logger.info("Payment initialization recovery schedule registered", result);
  } catch (error) {
    logger.error(
      "Payment initialization recovery schedule registration failed",
      {
        message: error.message,
      },
    );
  }
});

paymentWebhookRecoveryWorker.on("ready", async () => {
  logger.info("NovaCart payment webhook recovery worker is ready");

  try {
    const result = await schedulePaymentWebhookRecovery(60000);

    logger.info("Payment webhook recovery schedule registered", result);
  } catch (error) {
    logger.error("Payment webhook recovery schedule registration failed", {
      message: error.message,
    });
  }
});

const shutdownWorker = async (signal) => {
  logger.info(`${signal} received. Shutting down workers...`);

  try {
    await Promise.all([
      emailWorker.close(),
      imageCleanupWorker.close(),
      paymentReconciliationWorker.close(),
      paymentWebhookRecoveryWorker.close(),
    ]);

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
