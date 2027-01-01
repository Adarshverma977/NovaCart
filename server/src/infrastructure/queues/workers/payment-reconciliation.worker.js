import { Worker } from "bullmq";
import { redisConnection } from "../redis.connection.js";
import logger from "../../logging/logger.js";
import {
  reconcilePayment,
  reconcilePendingPayments,
} from "../../payment/payment-reconciliation.service.js";
import {
  recoverPaymentInitialization,
  recoverPendingPaymentInitializations,
} from "../../../modules/services/payment.service.js";
import {
  recoverPaymentWebhookEvent,
  recoverPendingPaymentWebhookEvents,
} from "../../../modules/services/payment-webhook.service.js";

const processPaymentReconciliationJob = async (job) => {
  if (job.name === "reconcile-payment") {
    const { paymentId } = job.data;

    if (!paymentId) {
      throw new Error("Payment ID is required");
    }

    const result = await reconcilePayment(paymentId);

    logger.info("Individual payment reconciliation job processed", {
      jobId: job.id,
      paymentId,
      result,
    });

    return result;
  }

  if (job.name === "reconcile-pending-payments") {
    const result = await reconcilePendingPayments();

    logger.info("Scheduled payment reconciliation job processed", {
      jobId: job.id,
      result,
    });

    return result;
  }

  if (job.name === "recover-payment-initialization") {
    const { paymentId } = job.data;

    if (!paymentId) {
      throw new Error("Payment ID is required");
    }

    const result = await recoverPaymentInitialization(paymentId);

    logger.info("Individual payment initialization recovery processed", {
      jobId: job.id,
      paymentId,
      result,
    });

    return result;
  }

  if (job.name === "recover-pending-payment-initializations") {
    const result = await recoverPendingPaymentInitializations();

    logger.info("Scheduled payment initialization recovery processed", {
      jobId: job.id,
      result,
    });

    return result;
  }

  throw new Error(`Unsupported payment reconciliation job: ${job.name}`);
};

const processPaymentWebhookRecoveryJob = async (job) => {
  if (job.name === "recover-webhook-event") {
    const { eventId } = job.data;

    if (!eventId) {
      throw new Error("Webhook event ID is required");
    }

    const result = await recoverPaymentWebhookEvent(eventId);

    logger.info("Individual webhook recovery job processed", {
      jobId: job.id,
      eventId,
      result,
    });

    return result;
  }

  if (job.name === "recover-pending-webhooks") {
    const result = await recoverPendingPaymentWebhookEvents();

    logger.info("Scheduled webhook recovery job processed", {
      jobId: job.id,
      result,
    });

    return result;
  }

  throw new Error(`Unsupported webhook recovery job: ${job.name}`);
};

export const paymentReconciliationWorker = new Worker(
  "payment-reconciliation-queue",
  processPaymentReconciliationJob,
  {
    connection: redisConnection,
    concurrency: 5,
  },
);

export const paymentWebhookRecoveryWorker = new Worker(
  "payment-webhook-recovery-queue",
  processPaymentWebhookRecoveryJob,
  {
    connection: redisConnection,
    concurrency: 5,
  },
);

paymentReconciliationWorker.on("completed", (job, result) => {
  logger.info("Payment reconciliation job completed", {
    jobId: job.id,
    jobName: job.name,
    result,
  });
});

paymentReconciliationWorker.on("failed", (job, error) => {
  logger.error("Payment reconciliation job failed", {
    jobId: job?.id,
    jobName: job?.name,
    message: error.message,
  });
});

paymentReconciliationWorker.on("error", (error) => {
  logger.error("Payment reconciliation worker error", {
    message: error.message,
  });
});

paymentWebhookRecoveryWorker.on("completed", (job, result) => {
  logger.info("Payment webhook recovery job completed", {
    jobId: job.id,
    jobName: job.name,
    result,
  });
});

paymentWebhookRecoveryWorker.on("failed", (job, error) => {
  logger.error("Payment webhook recovery job failed", {
    jobId: job?.id,
    jobName: job?.name,
    message: error.message,
  });
});

paymentWebhookRecoveryWorker.on("error", (error) => {
  logger.error("Payment webhook recovery worker error", {
    message: error.message,
  });
});
