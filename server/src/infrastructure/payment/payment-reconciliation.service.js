import mongoose from "mongoose";
import getRazorpay from "../../config/razorpay.js";
import Order from "../../modules/models/order.model.js";
import Payment from "../../modules/models/payment.model.js";
import PaymentAttempt, {
  PAYMENT_ATTEMPT_STATUSES,
} from "../../modules/models/payment-attempt.model.js";
import AppError from "../../shared/errors/AppError.js";
import logger from "../logging/logger.js";
import {
  PAYMENT_STATUSES,
  PAYMENT_GATEWAY,
  isValidPaymentTransition,
} from "../../modules/constants/payment.constants.js";

const LEASE_DURATION_MS = 2 * 60 * 1000;
const BASE_RETRY_DELAY_MS = 30 * 1000;
const MAX_RETRY_DELAY_MS = 30 * 60 * 1000;
const MAX_RECONCILIATION_ATTEMPTS = 20;
const DEFAULT_BATCH_SIZE = 50;
const MAX_BATCH_SIZE = 200;

const getRetryDelay = (attempt) =>
  Math.min(
    BASE_RETRY_DELAY_MS * 2 ** Math.max(attempt - 1, 0),
    MAX_RETRY_DELAY_MS,
  );

const getNextAttemptAt = (attempt) =>
  new Date(Date.now() + getRetryDelay(attempt));

const getGatewayPayment = async (razorpay, payment) => {
  if (payment.gatewayPaymentId) {
    return razorpay.payments.fetch(payment.gatewayPaymentId);
  }

  const response = await razorpay.orders.fetchPayments(payment.gatewayOrderId);

  const payments = Array.isArray(response?.items) ? response.items : [];

  if (payments.length === 0) {
    return null;
  }

  const matchingPayments = payments.filter(
    (item) =>
      item.order_id === payment.gatewayOrderId &&
      Number(item.amount) === payment.amount &&
      item.currency === payment.currency,
  );

  if (matchingPayments.length === 0) {
    throw new AppError("No matching payment found for the gateway order", 409);
  }

  const priority = {
    captured: 3,
    authorized: 2,
    failed: 1,
  };

  matchingPayments.sort(
    (a, b) => (priority[b.status] ?? 0) - (priority[a.status] ?? 0),
  );

  return matchingPayments[0];
};

const mapGatewayStatus = (gatewayStatus) => {
  const statusMap = {
    captured: PAYMENT_STATUSES.CAPTURED,
    authorized: PAYMENT_STATUSES.AUTHORIZED,
    failed: PAYMENT_STATUSES.FAILED,
  };

  return statusMap[gatewayStatus] ?? null;
};

const mapAttemptStatus = (paymentStatus) => {
  const statusMap = {
    [PAYMENT_STATUSES.PENDING]: PAYMENT_ATTEMPT_STATUSES.PENDING,
    [PAYMENT_STATUSES.AUTHORIZED]: PAYMENT_ATTEMPT_STATUSES.AUTHORIZED,
    [PAYMENT_STATUSES.CAPTURED]: PAYMENT_ATTEMPT_STATUSES.CAPTURED,
    [PAYMENT_STATUSES.FAILED]: PAYMENT_ATTEMPT_STATUSES.FAILED,
    [PAYMENT_STATUSES.CANCELLED]: PAYMENT_ATTEMPT_STATUSES.CANCELLED,
  };

  return statusMap[paymentStatus] ?? null;
};

const syncPaymentAttempt = async (payment, gatewayPayment, session) => {
  const status = mapAttemptStatus(payment.status);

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
    gatewayPaymentId: gatewayPayment?.id || payment.gatewayPaymentId || null,
  };

  if (status === PAYMENT_ATTEMPT_STATUSES.FAILED) {
    update.failureReason =
      gatewayPayment?.error_description ||
      gatewayPayment?.error_reason ||
      payment.failureReason ||
      "Payment failed at gateway";

    update.gatewayErrorCode = gatewayPayment?.error_code || null;
    update.gatewayErrorDescription = gatewayPayment?.error_description || null;
  }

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

const validateGatewayPayment = (gatewayPayment, payment) => {
  if (!gatewayPayment || typeof gatewayPayment !== "object") {
    throw new AppError("Invalid gateway payment response", 502);
  }

  if (gatewayPayment.order_id !== payment.gatewayOrderId) {
    throw new AppError("Gateway order reference mismatch", 409);
  }

  if (
    !Number.isSafeInteger(Number(gatewayPayment.amount)) ||
    Number(gatewayPayment.amount) !== payment.amount
  ) {
    throw new AppError("Gateway payment amount mismatch", 409);
  }

  if (gatewayPayment.currency !== payment.currency) {
    throw new AppError("Gateway payment currency mismatch", 409);
  }

  if (typeof gatewayPayment.id !== "string" || !gatewayPayment.id.trim()) {
    throw new AppError("Gateway payment reference is missing", 409);
  }
};

const releaseLeaseForRetry = async (
  paymentId,
  leaseUntil,
  attempt,
  errorMessage = null,
) => {
  const nextAttemptAt = getNextAttemptAt(attempt);

  const result = await Payment.updateOne(
    {
      _id: paymentId,
      reconciliationLeaseUntil: leaseUntil,
    },
    {
      $set: {
        lastReconciledAt: new Date(),
        nextReconciliationAt: nextAttemptAt,
        reconciliationLeaseUntil: null,
        lastReconciliationError: errorMessage,
      },
    },
  );

  return {
    released: result.modifiedCount === 1,
    nextAttemptAt,
  };
};

const markAttemptsExhausted = async (paymentId, leaseUntil, attempt) => {
  const result = await Payment.updateOne(
    {
      _id: paymentId,
      reconciliationLeaseUntil: leaseUntil,
    },
    {
      $set: {
        reconciliationLeaseUntil: null,
        nextReconciliationAt: null,
        lastReconciledAt: new Date(),
        lastReconciliationError:
          "Maximum payment reconciliation attempts exhausted",
      },
    },
  );

  if (result.modifiedCount === 1) {
    logger.error("Payment reconciliation attempts exhausted", {
      paymentId: paymentId.toString(),
      attempts: attempt,
    });
  }
};

const applyGatewayPayment = async (
  paymentId,
  leaseUntil,
  gatewayPayment,
  attempt,
) => {
  const nextStatus = mapGatewayStatus(gatewayPayment.status);
  const session = await mongoose.startSession();

  try {
    let result;

    await session.withTransaction(async () => {
      const payment = await Payment.findOne({
        _id: paymentId,
        reconciliationLeaseUntil: leaseUntil,
      }).session(session);

      if (!payment) {
        throw new AppError("Reconciliation lease is no longer valid", 409);
      }

      if (payment.status === PAYMENT_STATUSES.CAPTURED) {
        payment.reconciliationLeaseUntil = null;
        payment.nextReconciliationAt = null;
        payment.lastReconciledAt = new Date();
        payment.lastReconciliationError = null;

        await payment.save({ session });

        await syncPaymentAttempt(payment, gatewayPayment, session);

        result = {
          updated: false,
          reason: "Payment is already captured",
        };

        return;
      }

      if (
        payment.gatewayPaymentId &&
        payment.gatewayPaymentId !== gatewayPayment.id
      ) {
        throw new AppError("Gateway payment reference mismatch", 409);
      }

      if (!nextStatus) {
        payment.lastReconciledAt = new Date();
        payment.nextReconciliationAt = getNextAttemptAt(attempt);
        payment.reconciliationLeaseUntil = null;
        payment.lastReconciliationError = null;

        await payment.save({ session });

        result = {
          updated: false,
          reason: "Gateway payment is not in an actionable state",
          nextAttemptAt: payment.nextReconciliationAt,
        };

        return;
      }

      if (
        payment.status !== nextStatus &&
        !isValidPaymentTransition(payment.status, nextStatus)
      ) {
        throw new AppError(
          `Invalid payment transition: ${payment.status} to ${nextStatus}`,
          409,
        );
      }

      const order = await Order.findById(payment.order).session(session);

      if (!order) {
        throw new AppError("Associated order not found", 404);
      }

      if (
        nextStatus === PAYMENT_STATUSES.CAPTURED &&
        order.payment?.transactionReference &&
        order.payment.transactionReference !== gatewayPayment.id
      ) {
        throw new AppError(
          "Order already contains a different payment reference",
          409,
        );
      }

      payment.status = nextStatus;
      payment.gatewayPaymentId = gatewayPayment.id;

      if (nextStatus === PAYMENT_STATUSES.CAPTURED) {
        payment.capturedAmount = Number(gatewayPayment.amount);
        payment.paidAt = payment.paidAt ?? new Date();
        payment.activeOrderKey = null;

        order.payment.status = "paid";
        order.payment.transactionReference = gatewayPayment.id;
        order.payment.paidAt = payment.paidAt;
      }

      if (nextStatus === PAYMENT_STATUSES.FAILED) {
        payment.failedAt = payment.failedAt ?? new Date();
        payment.failureReason =
          gatewayPayment.error_description ||
          gatewayPayment.error_reason ||
          "Payment failed at gateway";
        payment.activeOrderKey = null;
      }

      payment.lastReconciledAt = new Date();
      payment.nextReconciliationAt =
        nextStatus === PAYMENT_STATUSES.AUTHORIZED
          ? getNextAttemptAt(attempt)
          : null;
      payment.reconciliationLeaseUntil = null;
      payment.lastReconciliationError = null;

      await payment.save({ session });

      if (nextStatus === PAYMENT_STATUSES.CAPTURED) {
        await order.save({ session });
      }

      await syncPaymentAttempt(payment, gatewayPayment, session);

      result = {
        updated: true,
        status: nextStatus,
        paymentId: payment._id,
        nextAttemptAt: payment.nextReconciliationAt,
      };
    });

    return result;
  } finally {
    await session.endSession();
  }
};

export const reconcilePayment = async (paymentId) => {
  if (!mongoose.isValidObjectId(paymentId)) {
    throw new AppError("Invalid payment ID", 400);
  }

  const now = new Date();
  const leaseUntil = new Date(now.getTime() + LEASE_DURATION_MS);

  const payment = await Payment.findOneAndUpdate(
    {
      _id: paymentId,
      gateway: PAYMENT_GATEWAY,
      status: {
        $in: [PAYMENT_STATUSES.PENDING, PAYMENT_STATUSES.AUTHORIZED],
      },
      gatewayOrderId: {
        $type: "string",
        $ne: "",
      },
      $and: [
        {
          $or: [
            { nextReconciliationAt: null },
            { nextReconciliationAt: { $lte: now } },
          ],
        },
        {
          $or: [
            { reconciliationLeaseUntil: null },
            { reconciliationLeaseUntil: { $lte: now } },
          ],
        },
        {
          reconciliationAttempts: {
            $lt: MAX_RECONCILIATION_ATTEMPTS,
          },
        },
      ],
    },
    {
      $set: {
        reconciliationLeaseUntil: leaseUntil,
      },
      $inc: {
        reconciliationAttempts: 1,
      },
    },
    {
      new: true,
    },
  );

  if (!payment) {
    return {
      reconciled: false,
      reason: "Payment is not eligible or is already being reconciled",
    };
  }

  try {
    const razorpay = getRazorpay();
    const gatewayPayment = await getGatewayPayment(razorpay, payment);

    if (!gatewayPayment) {
      if (payment.reconciliationAttempts >= MAX_RECONCILIATION_ATTEMPTS) {
        await markAttemptsExhausted(
          payment._id,
          leaseUntil,
          payment.reconciliationAttempts,
        );

        return {
          reconciled: false,
          reason: "Maximum reconciliation attempts exhausted",
        };
      }

      const retry = await releaseLeaseForRetry(
        payment._id,
        leaseUntil,
        payment.reconciliationAttempts,
      );

      return {
        reconciled: false,
        reason: "No gateway payment attempt found yet",
        nextAttemptAt: retry.nextAttemptAt,
      };
    }

    validateGatewayPayment(gatewayPayment, payment);

    if (
      payment.reconciliationAttempts >= MAX_RECONCILIATION_ATTEMPTS &&
      mapGatewayStatus(gatewayPayment.status) !== PAYMENT_STATUSES.CAPTURED &&
      mapGatewayStatus(gatewayPayment.status) !== PAYMENT_STATUSES.FAILED
    ) {
      await markAttemptsExhausted(
        payment._id,
        leaseUntil,
        payment.reconciliationAttempts,
      );

      return {
        reconciled: false,
        reason: "Maximum reconciliation attempts exhausted",
      };
    }

    const result = await applyGatewayPayment(
      payment._id,
      leaseUntil,
      gatewayPayment,
      payment.reconciliationAttempts,
    );

    return {
      reconciled: true,
      ...result,
    };
  } catch (error) {
    if (payment.reconciliationAttempts >= MAX_RECONCILIATION_ATTEMPTS) {
      await markAttemptsExhausted(
        payment._id,
        leaseUntil,
        payment.reconciliationAttempts,
      );
    } else {
      const retry = await releaseLeaseForRetry(
        payment._id,
        leaseUntil,
        payment.reconciliationAttempts,
        error.message,
      );

      logger.error("Payment reconciliation failed", {
        paymentId: payment._id.toString(),
        message: error.message,
        attempt: payment.reconciliationAttempts,
        nextAttemptAt: retry.nextAttemptAt,
      });
    }

    return {
      reconciled: false,
      paymentId: payment._id,
      reason: error.message,
    };
  }
};

export const reconcilePendingPayments = async (
  batchSize = DEFAULT_BATCH_SIZE,
) => {
  if (
    !Number.isInteger(batchSize) ||
    batchSize < 1 ||
    batchSize > MAX_BATCH_SIZE
  ) {
    throw new AppError(
      `Batch size must be between 1 and ${MAX_BATCH_SIZE}`,
      400,
    );
  }

  const now = new Date();

  const payments = await Payment.find({
    gateway: PAYMENT_GATEWAY,
    status: {
      $in: [PAYMENT_STATUSES.PENDING, PAYMENT_STATUSES.AUTHORIZED],
    },
    gatewayOrderId: {
      $type: "string",
      $ne: "",
    },
    $and: [
      {
        $or: [
          { nextReconciliationAt: null },
          { nextReconciliationAt: { $lte: now } },
        ],
      },
      {
        $or: [
          { reconciliationLeaseUntil: null },
          { reconciliationLeaseUntil: { $lte: now } },
        ],
      },
      {
        reconciliationAttempts: {
          $lt: MAX_RECONCILIATION_ATTEMPTS,
        },
      },
    ],
  })
    .select("_id")
    .sort({ createdAt: 1 })
    .limit(batchSize)
    .lean();

  const results = [];

  for (const payment of payments) {
    const result = await reconcilePayment(payment._id);
    results.push(result);
  }

  const summary = {
    total: results.length,
    reconciled: results.filter((item) => item.reconciled).length,
    skippedOrFailed: results.filter((item) => !item.reconciled).length,
  };

  logger.info("Payment reconciliation batch completed", summary);

  return summary;
};
