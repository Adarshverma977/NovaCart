import { Queue } from "bullmq";
import { redisConnection } from "./redis.connection.js";

const defaultRetention = {
  removeOnComplete: {
    count: 1000,
  },
  removeOnFail: {
    count: 5000,
  },
};

export const emailQueue = new Queue("email-queue", {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 2000,
    },
    ...defaultRetention,
  },
});

export const imageCleanupQueue = new Queue("image-cleanup-queue", {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 5,
    backoff: {
      type: "exponential",
      delay: 5000,
      maxDelay: 60000,
    },
    ...defaultRetention,
  },
});

export const paymentReconciliationQueue = new Queue(
  "payment-reconciliation-queue",
  {
    connection: redisConnection,
    defaultJobOptions: {
      attempts: 3,
      backoff: {
        type: "exponential",
        delay: 10000,
        maxDelay: 300000,
      },
      ...defaultRetention,
    },
  },
);

export const paymentWebhookRecoveryQueue = new Queue(
  "payment-webhook-recovery-queue",
  {
    connection: redisConnection,
    defaultJobOptions: {
      attempts: 3,
      backoff: {
        type: "exponential",
        delay: 10000,
        maxDelay: 300000,
      },
      ...defaultRetention,
    },
  },
);
