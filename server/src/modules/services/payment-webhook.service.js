import crypto from "crypto";
import mongoose from "mongoose";
import { env } from "../../config/env.js";
import getRazorpay from "../../config/razorpay.js";
import AppError from "../../shared/errors/AppError.js";
import Order from "../models/order.model.js";
import Payment from "../models/payment.model.js";
import PaymentAttempt, {
  PAYMENT_ATTEMPT_STATUSES,
} from "../models/payment-attempt.model.js";
import PaymentWebhookEvent from "../models/payment-webhook-event.model.js";
import {
  PAYMENT_STATUSES,
  isValidPaymentTransition,
} from "../constants/payment.constants.js";
import {
  addPaymentReconciliationJob,
  addPaymentWebhookRecoveryJob,
} from "../../infrastructure/queues/payment-reconciliation.producer.js";
import logger from "../../infrastructure/logging/logger.js";

const PROCESSING_LEASE_MS = 2 * 60 * 1000;
const MAX_WEBHOOK_ATTEMPTS = 10;
const BASE_RETRY_DELAY_MS = 5000;
const MAX_RETRY_DELAY_MS = 15 * 60 * 1000;

const SUPPORTED_EVENTS = [
  "payment.authorized",
  "payment.captured",
  "payment.failed",
  "order.paid",
  "refund.processed",
];

const verifyWebhookSignature = (rawBody, signature) => {
  if (!env.RAZORPAY_WEBHOOK_SECRET) {
    throw new AppError("Payment webhook is not configured", 503);
  }

  if (!Buffer.isBuffer(rawBody) || typeof signature !== "string") {
    throw new AppError("Invalid webhook request", 400);
  }

  if (!/^[a-f0-9]{128}$/i.test(signature)) {
    throw new AppError("Invalid webhook signature", 401);
  }

  const expectedSignature = crypto
    .createHmac("sha256", env.RAZORPAY_WEBHOOK_SECRET)
    .update(rawBody)
    .digest("hex");

  const expected = Buffer.from(expectedSignature, "hex");
  const received = Buffer.from(signature, "hex");

  if (
    expected.length !== received.length ||
    !crypto.timingSafeEqual(expected, received)
  ) {
    throw new AppError("Invalid webhook signature", 401);
  }
};

const getPaymentEventData = (payload) => {
  const paymentEntity = payload?.payment?.entity;
  const orderEntity = payload?.order?.entity;

  return {
    paymentEntity,
    gatewayOrderId: paymentEntity?.order_id || orderEntity?.id || null,
    gatewayPaymentId: paymentEntity?.id || null,
  };
};

const getRetryDelay = (attempt) =>
  Math.min(
    BASE_RETRY_DELAY_MS * 2 ** Math.max(0, attempt - 1),
    MAX_RETRY_DELAY_MS,
  );

const enqueueWebhookRecovery = async (event, delay) => {
  try {
    await addPaymentWebhookRecoveryJob(event.eventId, delay);
  } catch (error) {
    logger.error("Webhook recovery job enqueue failed", {
      eventId: event.eventId,
      delay,
      message: error.message,
    });
  }
};

const enqueueReconciliation = async (gatewayOrderId, eventId) => {
  if (!gatewayOrderId) {
    return;
  }

  try {
    const payment = await Payment.findOne({ gatewayOrderId }).select("_id");

    if (!payment) {
      return;
    }

    await addPaymentReconciliationJob(payment._id, 1000);
  } catch (error) {
    logger.error("Webhook reconciliation job enqueue failed", {
      eventId,
      gatewayOrderId,
      message: error.message,
    });
  }
};

const resolveOrderPaidPayment = async (gatewayOrderId) => {
  const razorpay = getRazorpay();

  const response = await razorpay.orders.fetchPayments(gatewayOrderId);
  const payments = Array.isArray(response?.items) ? response.items : [];

  const capturedPayments = payments.filter(
    (item) => item.status === "captured" && item.order_id === gatewayOrderId,
  );

  if (capturedPayments.length === 0) {
    throw new AppError(
      "Captured payment details are not available for this order",
      409,
    );
  }

  if (capturedPayments.length > 1) {
    throw new AppError(
      "Multiple captured payments found for the same gateway order",
      409,
    );
  }

  return capturedPayments[0];
};

const getNextPaymentStatus = (eventType) => {
  const eventStatusMap = {
    "payment.authorized": PAYMENT_STATUSES.AUTHORIZED,
    "payment.captured": PAYMENT_STATUSES.CAPTURED,
    "payment.failed": PAYMENT_STATUSES.FAILED,
    "order.paid": PAYMENT_STATUSES.CAPTURED,
  };

  return eventStatusMap[eventType] ?? null;
};

const getAttemptStatus = (paymentStatus) => {
  const statusMap = {
    [PAYMENT_STATUSES.PENDING]: PAYMENT_ATTEMPT_STATUSES.PENDING,
    [PAYMENT_STATUSES.AUTHORIZED]: PAYMENT_ATTEMPT_STATUSES.AUTHORIZED,
    [PAYMENT_STATUSES.CAPTURED]: PAYMENT_ATTEMPT_STATUSES.CAPTURED,
    [PAYMENT_STATUSES.FAILED]: PAYMENT_ATTEMPT_STATUSES.FAILED,
    [PAYMENT_STATUSES.CANCELLED]: PAYMENT_ATTEMPT_STATUSES.CANCELLED,
  };

  return statusMap[paymentStatus] || null;
};

const syncPaymentAttempt = async (payment, paymentEntity = {}, session) => {
  const status = getAttemptStatus(payment.status);

  if (!status) {
    return null;
  }

  const terminalStatuses = [
    PAYMENT_ATTEMPT_STATUSES.CAPTURED,
    PAYMENT_ATTEMPT_STATUSES.FAILED,
    PAYMENT_ATTEMPT_STATUSES.CANCELLED,
  ];

  const update = {
    status,
    gatewayOrderId: payment.gatewayOrderId,
    gatewayPaymentId: paymentEntity.id || payment.gatewayPaymentId || null,
    failureReason:
      paymentEntity.error_description ||
      paymentEntity.error_reason ||
      payment.failureReason ||
      null,
    gatewayErrorCode: paymentEntity.error_code || null,
    gatewayErrorDescription: paymentEntity.error_description || null,
  };

  if (terminalStatuses.includes(status)) {
    update.completedAt = new Date();
  }

  return PaymentAttempt.findOneAndUpdate(
    {
      payment: payment._id,
      attemptNumber: 1,
    },
    {
      $set: update,
      $setOnInsert: {
        order: payment.order,
        user: payment.user,
        gateway: payment.gateway,
        amount: payment.amount,
        currency: payment.currency,
        initiatedAt: payment.createdAt || new Date(),
      },
    },
    {
      upsert: true,
      new: true,
      runValidators: true,
      setDefaultsOnInsert: true,
      session,
    },
  );
};

const validateWebhookPayment = (paymentEntity, payment, eventType) => {
  if (!paymentEntity || typeof paymentEntity !== "object") {
    throw new AppError("Webhook payment details are incomplete", 400);
  }

  if (typeof paymentEntity.id !== "string" || !paymentEntity.id.trim()) {
    throw new AppError("Webhook payment reference is missing", 400);
  }

  if (paymentEntity.order_id !== payment.gatewayOrderId) {
    throw new AppError("Webhook gateway order reference mismatch", 409);
  }

  const gatewayAmount = Number(paymentEntity.amount);

  if (
    !Number.isSafeInteger(gatewayAmount) ||
    gatewayAmount !== payment.amount
  ) {
    throw new AppError("Webhook payment amount mismatch", 400);
  }

  if (paymentEntity.currency !== payment.currency) {
    throw new AppError("Webhook payment currency mismatch", 400);
  }

  const expectedGatewayStatuses = {
    "payment.authorized": "authorized",
    "payment.captured": "captured",
    "payment.failed": "failed",
    "order.paid": "captured",
  };

  const expectedStatus = expectedGatewayStatuses[eventType];

  if (expectedStatus && paymentEntity.status !== expectedStatus) {
    throw new AppError(
      "Webhook event and gateway payment status mismatch",
      409,
    );
  }
};

const processPaymentEvent = async (eventType, payload) => {
  let { paymentEntity, gatewayOrderId, gatewayPaymentId } =
    getPaymentEventData(payload);

  if (!SUPPORTED_EVENTS.includes(eventType)) {
    return {
      ignored: true,
      message: "Unsupported webhook event ignored",
    };
  }

  if (eventType === "refund.processed") {
    return {
      ignored: true,
      message: "Refund event received; refund workflow is not implemented yet",
    };
  }

  if (!gatewayOrderId) {
    throw new AppError("Webhook gateway order reference is missing", 400);
  }

  if (eventType === "order.paid" && !paymentEntity) {
    paymentEntity = await resolveOrderPaidPayment(gatewayOrderId);
    gatewayPaymentId = paymentEntity.id;
  }

  if (!paymentEntity || !gatewayPaymentId) {
    throw new AppError("Webhook payment details are incomplete", 400);
  }

  const payment = await Payment.findOne({ gatewayOrderId });

  if (!payment) {
    throw new AppError("Matching payment record was not found", 404);
  }

  validateWebhookPayment(paymentEntity, payment, eventType);

  if (
    payment.gatewayPaymentId &&
    payment.gatewayPaymentId !== gatewayPaymentId
  ) {
    throw new AppError("Webhook payment reference mismatch", 409);
  }

  const nextStatus = getNextPaymentStatus(eventType);

  if (!nextStatus) {
    return {
      ignored: true,
      message: "Unsupported payment transition ignored",
    };
  }

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const currentPayment = await Payment.findOne({
        _id: payment._id,
        gatewayOrderId,
      }).session(session);

      if (!currentPayment) {
        throw new AppError("Payment record was not found", 404);
      }

      if (currentPayment.amount !== Number(paymentEntity.amount)) {
        throw new AppError("Payment amount mismatch", 409);
      }

      if (
        currentPayment.gatewayPaymentId &&
        currentPayment.gatewayPaymentId !== gatewayPaymentId
      ) {
        throw new AppError("Payment reference mismatch", 409);
      }

      const currentOrder = await Order.findOne({
        _id: currentPayment.order,
        user: currentPayment.user,
      }).session(session);

      if (!currentOrder) {
        throw new AppError("Related order was not found", 404);
      }

      if (
        nextStatus === PAYMENT_STATUSES.CAPTURED &&
        currentOrder.payment.transactionReference &&
        currentOrder.payment.transactionReference !== gatewayPaymentId
      ) {
        throw new AppError(
          "Order already has a different payment reference",
          409,
        );
      }

      if (currentPayment.status === PAYMENT_STATUSES.CAPTURED) {
        if (nextStatus !== PAYMENT_STATUSES.CAPTURED) {
          await syncPaymentAttempt(currentPayment, paymentEntity, session);

          return;
        }

        currentPayment.gatewayPaymentId = gatewayPaymentId;
        currentPayment.capturedAmount = Number(paymentEntity.amount);
        currentPayment.paidAt = currentPayment.paidAt || new Date();
        currentPayment.activeOrderKey = null;

        currentOrder.payment.status = "paid";
        currentOrder.payment.transactionReference = gatewayPaymentId;
        currentOrder.payment.paidAt = currentPayment.paidAt;

        await currentPayment.save({ session });
        await currentOrder.save({ session });

        await syncPaymentAttempt(currentPayment, paymentEntity, session);

        return;
      }

      if (!isValidPaymentTransition(currentPayment.status, nextStatus)) {
        logger.warn("Out-of-order payment webhook transition ignored", {
          eventType,
          paymentId: currentPayment._id.toString(),
          currentStatus: currentPayment.status,
          requestedStatus: nextStatus,
          gatewayPaymentId,
        });

        return;
      }

      currentPayment.status = nextStatus;
      currentPayment.gatewayPaymentId = gatewayPaymentId;

      if (nextStatus === PAYMENT_STATUSES.CAPTURED) {
        currentPayment.capturedAmount = Number(paymentEntity.amount);
        currentPayment.paidAt = currentPayment.paidAt || new Date();
        currentPayment.activeOrderKey = null;

        currentOrder.payment.status = "paid";
        currentOrder.payment.transactionReference = gatewayPaymentId;
        currentOrder.payment.paidAt = currentPayment.paidAt;

        await currentOrder.save({ session });
      }

      if (nextStatus === PAYMENT_STATUSES.FAILED) {
        currentPayment.failedAt = currentPayment.failedAt || new Date();
        currentPayment.failureReason =
          paymentEntity.error_description ||
          paymentEntity.error_reason ||
          "Payment failed";

        currentPayment.activeOrderKey = null;
      }

      await currentPayment.save({ session });

      await syncPaymentAttempt(currentPayment, paymentEntity, session);
    });
  } finally {
    await session.endSession();
  }

  return {
    ignored: false,
    message: "Webhook payment event processed",
  };
};

const claimWebhookEvent = async (eventId) => {
  const now = new Date();
  const leaseUntil = new Date(now.getTime() + PROCESSING_LEASE_MS);

  const event = await PaymentWebhookEvent.findOneAndUpdate(
    {
      eventId,
      $or: [
        { status: "received" },
        {
          status: "failed",
          attempts: { $lt: MAX_WEBHOOK_ATTEMPTS },
          $or: [{ nextAttemptAt: null }, { nextAttemptAt: { $lte: now } }],
        },
        {
          status: "processing",
          processingLeaseUntil: { $lte: now },
        },
      ],
    },
    {
      $set: {
        status: "processing",
        processingStartedAt: now,
        processingLeaseUntil: leaseUntil,
        lastAttemptAt: now,
        failureReason: null,
      },
      $inc: {
        attempts: 1,
      },
    },
    {
      new: true,
    },
  ).select("+payload");

  return event ? { event, leaseUntil } : null;
};

const markWebhookProcessed = async (eventId, leaseUntil) => {
  const result = await PaymentWebhookEvent.updateOne(
    {
      eventId,
      status: "processing",
      processingLeaseUntil: leaseUntil,
    },
    {
      $set: {
        status: "processed",
        processedAt: new Date(),
        failureReason: null,
        processingLeaseUntil: null,
        nextAttemptAt: null,
      },
    },
  );

  if (result.modifiedCount !== 1) {
    throw new AppError("Webhook processing lease was lost", 409);
  }
};

const markWebhookFailed = async (event, leaseUntil, error) => {
  const delay = getRetryDelay(event.attempts);
  const exhausted = event.attempts >= MAX_WEBHOOK_ATTEMPTS;
  const nextAttemptAt = exhausted ? null : new Date(Date.now() + delay);

  const result = await PaymentWebhookEvent.updateOne(
    {
      _id: event._id,
      status: "processing",
      processingLeaseUntil: leaseUntil,
    },
    {
      $set: {
        status: "failed",
        failureReason: String(
          error.message || "Webhook processing failed",
        ).slice(0, 1000),
        processingLeaseUntil: null,
        nextAttemptAt,
      },
    },
  );

  if (result.modifiedCount === 1 && !exhausted) {
    await enqueueWebhookRecovery(event, delay);
  }

  if (exhausted && result.modifiedCount === 1) {
    logger.error("Webhook recovery attempts exhausted", {
      eventId: event.eventId,
      attempts: event.attempts,
      message: error.message,
    });
  }
};

const executeWebhookEvent = async (event, leaseUntil) => {
  let result;

  try {
    result = await processPaymentEvent(event.eventType, event.payload);
  } catch (error) {
    try {
      await markWebhookFailed(event, leaseUntil, error);
    } catch (markError) {
      logger.error("Unable to persist webhook failure state", {
        eventId: event.eventId,
        originalError: error.message,
        persistenceError: markError.message,
      });
    }

    throw error;
  }

  await markWebhookProcessed(event.eventId, leaseUntil);

  await enqueueReconciliation(event.gatewayOrderId, event.eventId);

  return {
    processed: true,
    ...result,
  };
};

export const recoverPaymentWebhookEvent = async (eventId) => {
  if (!eventId) {
    throw new AppError("Webhook event ID is required", 400);
  }

  const claim = await claimWebhookEvent(eventId);

  if (!claim) {
    return {
      recovered: false,
      message: "Webhook event is not eligible for recovery",
    };
  }

  const result = await executeWebhookEvent(claim.event, claim.leaseUntil);

  return {
    recovered: true,
    ...result,
  };
};

export const recoverPendingPaymentWebhookEvents = async (batchSize = 50) => {
  if (!Number.isInteger(batchSize) || batchSize < 1 || batchSize > 200) {
    throw new AppError("Invalid webhook recovery batch size", 400);
  }

  const now = new Date();

  const events = await PaymentWebhookEvent.find({
    $or: [
      { status: "received" },
      {
        status: "failed",
        attempts: { $lt: MAX_WEBHOOK_ATTEMPTS },
        $or: [{ nextAttemptAt: null }, { nextAttemptAt: { $lte: now } }],
      },
      {
        status: "processing",
        processingLeaseUntil: { $lte: now },
      },
    ],
  })
    .select("eventId")
    .sort({ createdAt: 1 })
    .limit(batchSize)
    .lean();

  const results = await Promise.allSettled(
    events.map((event) => recoverPaymentWebhookEvent(event.eventId)),
  );

  const recovered = results.filter(
    (result) => result.status === "fulfilled" && result.value.recovered,
  ).length;

  const failed = results.filter(
    (result) => result.status === "rejected",
  ).length;

  return {
    scanned: events.length,
    recovered,
    failed,
  };
};

export const handlePaymentWebhook = async (rawBody, signature, eventId) => {
  verifyWebhookSignature(rawBody, signature);

  if (
    typeof eventId !== "string" ||
    !eventId.trim() ||
    eventId.trim().length > 255
  ) {
    throw new AppError("Valid webhook event ID is required", 400);
  }

  let payload;

  try {
    payload = JSON.parse(rawBody.toString("utf8"));
  } catch {
    throw new AppError("Invalid webhook JSON payload", 400);
  }

  const eventType = payload?.event;

  if (!eventType || typeof eventType !== "string") {
    throw new AppError("Webhook event type is missing", 400);
  }

  const { gatewayOrderId, gatewayPaymentId } = getPaymentEventData(payload);

  const normalizedEventId = eventId.trim();

  try {
    await PaymentWebhookEvent.create({
      eventId: normalizedEventId,
      eventType,
      gatewayOrderId,
      gatewayPaymentId,
      payload,
      status: "received",
    });
  } catch (error) {
    if (error.code !== 11000) {
      throw error;
    }
  }

  const claim = await claimWebhookEvent(normalizedEventId);

  if (!claim) {
    const existingEvent = await PaymentWebhookEvent.findOne({
      eventId: normalizedEventId,
    }).select("status");

    if (existingEvent?.status === "processed") {
      return {
        received: true,
        duplicate: true,
        message: "Webhook event already processed",
      };
    }

    return {
      received: true,
      duplicate: true,
      message:
        "Webhook event is already being processed or scheduled for retry",
    };
  }

  const { event, leaseUntil } = claim;
  const result = await executeWebhookEvent(event, leaseUntil);

  return {
    received: true,
    duplicate: false,
    ...result,
  };
};
