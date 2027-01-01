import { randomUUID } from "crypto";
import {
  paymentReconciliationQueue,
  paymentWebhookRecoveryQueue,
} from "./queue.js";

const defaultRetention = {
  removeOnComplete: {
    count: 1000,
  },
  removeOnFail: {
    count: 5000,
  },
};

export const addPaymentReconciliationJob = async (paymentId, delay = 0) => {
  if (!paymentId) {
    throw new Error("Payment ID is required");
  }

  const job = await paymentReconciliationQueue.add(
    "reconcile-payment",
    { paymentId: paymentId.toString() },
    {
      delay,
      jobId: `payment-reconciliation-${paymentId}-${randomUUID()}`,
      ...defaultRetention,
    },
  );

  return {
    jobId: job.id,
    name: job.name,
  };
};

export const schedulePaymentReconciliation = async (intervalMs = 60000) => {
  const job = await paymentReconciliationQueue.add(
    "reconcile-pending-payments",
    {},
    {
      jobId: "reconcile-pending-payments-repeatable",
      repeat: {
        every: intervalMs,
      },
      ...defaultRetention,
    },
  );

  return {
    jobId: job.id,
    name: job.name,
  };
};

export const addPaymentInitializationRecoveryJob = async (
  paymentId,
  delay = 0,
) => {
  if (!paymentId) {
    throw new Error("Payment ID is required");
  }

  const job = await paymentReconciliationQueue.add(
    "recover-payment-initialization",
    {
      paymentId: paymentId.toString(),
    },
    {
      delay,
      jobId: `payment-initialization-recovery-${paymentId}-${randomUUID()}`,
      ...defaultRetention,
    },
  );

  return {
    jobId: job.id,
    name: job.name,
  };
};

export const schedulePaymentInitializationRecovery = async (
  intervalMs = 60000,
) => {
  const job = await paymentReconciliationQueue.add(
    "recover-pending-payment-initializations",
    {},
    {
      jobId: "recover-pending-payment-initializations-repeatable",
      repeat: {
        every: intervalMs,
      },
      ...defaultRetention,
    },
  );

  return {
    jobId: job.id,
    name: job.name,
  };
};

export const addPaymentWebhookRecoveryJob = async (eventId, delay = 0) => {
  if (!eventId) {
    throw new Error("Webhook event ID is required");
  }

  const job = await paymentWebhookRecoveryQueue.add(
    "recover-webhook-event",
    { eventId },
    {
      delay,
      jobId: `webhook-recovery-${randomUUID()}`,
      ...defaultRetention,
    },
  );

  return {
    jobId: job.id,
    name: job.name,
  };
};

export const schedulePaymentWebhookRecovery = async (intervalMs = 60000) => {
  const job = await paymentWebhookRecoveryQueue.add(
    "recover-pending-webhooks",
    {},
    {
      jobId: "recover-pending-webhooks-repeatable",
      repeat: {
        every: intervalMs,
      },
      ...defaultRetention,
    },
  );

  return {
    jobId: job.id,
    name: job.name,
  };
};
