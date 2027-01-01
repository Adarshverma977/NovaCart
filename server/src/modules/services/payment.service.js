import mongoose from "mongoose";
import crypto from "crypto";

import Order from "../models/order.model.js";
import Payment from "../models/payment.model.js";
import PaymentAttempt, {
  PAYMENT_ATTEMPT_STATUSES,
} from "../models/payment-attempt.model.js";

import getRazorpay from "../../config/razorpay.js";
import { env } from "../../config/env.js";

import AppError from "../../shared/errors/AppError.js";

import {
  PAYMENT_STATUSES,
  PAYMENT_CURRENCY,
  isValidPaymentTransition,
} from "../constants/payment.constants.js";

import {
  addPaymentReconciliationJob,
  addPaymentInitializationRecoveryJob,
} from "../../infrastructure/queues/payment-reconciliation.producer.js";

import logger from "../../infrastructure/logging/logger.js";

const INITIALIZATION_LEASE_MS = 120000;
const INITIALIZATION_RETRY_DELAY_MS = 60000;
const INITIALIZATION_RECOVERY_BATCH_SIZE = 50;

const convertRupeesToPaise = (amount) => {
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new AppError("Invalid order amount", 400);
  }

  const paise = Math.round(amount * 100);

  if (!Number.isSafeInteger(paise) || paise <= 0) {
    throw new AppError("Order amount is outside the supported range", 400);
  }

  return paise;
};

const generateReceipt = (paymentId) => `nc_${paymentId.toString()}`;

const serializePayment = (payment) => ({
  paymentId: payment._id,
  orderId: payment.order,
  amount: payment.amount,
  currency: payment.currency,
  status: payment.status,
  gateway: payment.gateway,
  gatewayOrderId: payment.gatewayOrderId,
  gatewayPaymentId: payment.gatewayPaymentId,
  createdAt: payment.createdAt,
});

const buildCheckout = (payment, order) => {
  if (!payment.gatewayOrderId) {
    throw new AppError(
      "Payment initialization is still being processed. Please retry shortly.",
      409,
    );
  }

  return {
    payment: serializePayment(payment),
    checkout: {
      key: env.RAZORPAY_KEY_ID,
      orderId: payment.gatewayOrderId,
      amount: payment.amount,
      currency: payment.currency,
      name: "NovaCart",
      description: `Payment for order ${order.orderNumber}`,
    },
  };
};

const upsertPaymentAttempt = async (
  payment,
  status,
  gatewayPayment = {},
  session = null,
) => {
  const terminalStatuses = [
    PAYMENT_ATTEMPT_STATUSES.CAPTURED,
    PAYMENT_ATTEMPT_STATUSES.FAILED,
    PAYMENT_ATTEMPT_STATUSES.CANCELLED,
  ];

  const update = {
    status,
    gatewayOrderId: payment.gatewayOrderId || gatewayPayment.order_id || null,
    gatewayPaymentId: gatewayPayment.id || payment.gatewayPaymentId || null,
    failureReason:
      gatewayPayment.error_description ||
      gatewayPayment.error_reason ||
      payment.failureReason ||
      null,
    gatewayErrorCode: gatewayPayment.error_code || null,
    gatewayErrorDescription: gatewayPayment.error_description || null,
  };

  if (terminalStatuses.includes(status)) {
    update.completedAt = new Date();
  }

  const query = PaymentAttempt.findOneAndUpdate(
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
    },
  );

  if (session) {
    query.session(session);
  }

  return query;
};

const enqueuePaymentReconciliation = async (paymentId, delay = 0) => {
  try {
    return await addPaymentReconciliationJob(paymentId, delay);
  } catch (error) {
    logger.error("Unable to enqueue payment reconciliation job", {
      paymentId: paymentId.toString(),
      message: error.message,
    });

    return null;
  }
};

const enqueuePaymentInitializationRecovery = async (
  paymentId,
  delay = INITIALIZATION_RETRY_DELAY_MS,
) => {
  try {
    return await addPaymentInitializationRecoveryJob(paymentId, delay);
  } catch (error) {
    logger.error("Unable to enqueue payment initialization recovery job", {
      paymentId: paymentId.toString(),
      delay,
      message: error.message,
    });

    return null;
  }
};

const verifyRazorpaySignature = (
  gatewayOrderId,
  gatewayPaymentId,
  signature,
) => {
  if (!env.RAZORPAY_KEY_SECRET) {
    throw new AppError("Payment gateway is not configured", 503);
  }

  if (typeof signature !== "string" || !/^[a-f0-9]{64}$/i.test(signature)) {
    return false;
  }

  const expectedSignature = crypto
    .createHmac("sha256", env.RAZORPAY_KEY_SECRET)
    .update(`${gatewayOrderId}|${gatewayPaymentId}`)
    .digest("hex");

  const expected = Buffer.from(expectedSignature, "hex");
  const received = Buffer.from(signature, "hex");

  return (
    expected.length === received.length &&
    crypto.timingSafeEqual(expected, received)
  );
};

const updateInitializationRecoveryState = async (
  paymentId,
  leaseUntil,
  errorMessage,
) => {
  const result = await Payment.updateOne(
    {
      _id: paymentId,
      gatewayOrderId: null,
      initializationLeaseUntil: leaseUntil,
    },
    {
      $set: {
        initializationStatus: "needs_recovery",
        initializationLeaseUntil: new Date(
          Date.now() + INITIALIZATION_RETRY_DELAY_MS,
        ),
        initializationError: String(
          errorMessage || "Payment initialization failed",
        ).slice(0, 1000),
      },
    },
  );

  if (result.modifiedCount === 1) {
    await enqueuePaymentInitializationRecovery(
      paymentId,
      INITIALIZATION_RETRY_DELAY_MS,
    );
  }

  return result.modifiedCount === 1;
};

const validateRecoveredGatewayOrder = (gatewayOrder, payment) => {
  if (!gatewayOrder || typeof gatewayOrder.id !== "string") {
    return false;
  }

  const notes = gatewayOrder.notes || {};

  return (
    gatewayOrder.receipt === payment.gatewayReceipt &&
    gatewayOrder.amount === payment.amount &&
    gatewayOrder.currency === payment.currency &&
    notes.paymentId === payment._id.toString() &&
    notes.orderId === payment.order.toString()
  );
};

export const recoverPaymentInitialization = async (paymentId) => {
  if (!mongoose.isValidObjectId(paymentId)) {
    throw new AppError("Invalid payment ID", 400);
  }

  const now = new Date();
  const leaseUntil = new Date(now.getTime() + INITIALIZATION_LEASE_MS);

  const payment = await Payment.findOneAndUpdate(
    {
      _id: paymentId,
      gatewayOrderId: null,
      initializationLeaseUntil: { $lte: now },
      initializationStatus: { $in: ["processing", "needs_recovery"] },
    },
    {
      $set: {
        initializationStatus: "processing",
        initializationLeaseUntil: leaseUntil,
      },
      $inc: {
        initializationAttempts: 1,
      },
    },
    {
      new: true,
    },
  ).select("+gatewayReceipt");

  if (!payment) {
    const existingPayment = await Payment.findById(paymentId).select(
      "gatewayOrderId initializationStatus initializationLeaseUntil",
    );

    if (!existingPayment) {
      throw new AppError("Payment not found", 404);
    }

    if (existingPayment.gatewayOrderId) {
      return {
        recovered: true,
        gatewayOrderId: existingPayment.gatewayOrderId,
      };
    }

    return {
      recovered: false,
      reason: "initialization_not_claimed",
    };
  }

  if (!payment.gatewayReceipt) {
    await updateInitializationRecoveryState(
      payment._id,
      leaseUntil,
      "Gateway receipt is missing. Automatic recovery is not possible.",
    );

    logger.error("Payment initialization cannot be recovered without receipt", {
      paymentId: payment._id.toString(),
    });

    return {
      recovered: false,
      reason: "gateway_receipt_missing",
    };
  }

  try {
    const razorpay = getRazorpay();

    const gatewayOrders = await razorpay.orders.all({
      receipt: payment.gatewayReceipt,
      count: 100,
    });

    const matchingOrders = (gatewayOrders.items || []).filter((item) =>
      validateRecoveredGatewayOrder(item, payment),
    );

    if (matchingOrders.length === 0) {
      await updateInitializationRecoveryState(
        payment._id,
        leaseUntil,
        "Gateway order was not found. Recovery will be retried.",
      );

      return {
        recovered: false,
        reason: "gateway_order_not_found",
      };
    }

    if (matchingOrders.length > 1) {
      await updateInitializationRecoveryState(
        payment._id,
        leaseUntil,
        "Multiple gateway orders matched the same receipt. Manual review required.",
      );

      logger.error("Multiple Razorpay orders matched a payment receipt", {
        paymentId: payment._id.toString(),
        receipt: payment.gatewayReceipt,
      });

      return {
        recovered: false,
        reason: "multiple_gateway_orders",
      };
    }

    const gatewayOrder = matchingOrders[0];

    const result = await Payment.updateOne(
      {
        _id: payment._id,
        gatewayOrderId: null,
        initializationStatus: "processing",
        initializationLeaseUntil: leaseUntil,
      },
      {
        $set: {
          gatewayOrderId: gatewayOrder.id,
          initializationStatus: "completed",
          initializationLeaseUntil: null,
          initializationError: null,
        },
      },
    );

    if (result.modifiedCount !== 1) {
      return {
        recovered: false,
        reason: "initialization_lease_lost",
      };
    }

    payment.gatewayOrderId = gatewayOrder.id;

    await upsertPaymentAttempt(payment, PAYMENT_ATTEMPT_STATUSES.PENDING);

    await enqueuePaymentReconciliation(payment._id, 1000);

    logger.info("Payment initialization recovered successfully", {
      paymentId: payment._id.toString(),
      gatewayOrderId: gatewayOrder.id,
    });

    return {
      recovered: true,
      gatewayOrderId: gatewayOrder.id,
    };
  } catch (error) {
    await updateInitializationRecoveryState(
      payment._id,
      leaseUntil,
      error.message,
    );

    logger.error("Payment initialization recovery failed", {
      paymentId: payment._id.toString(),
      message: error.message,
    });

    return {
      recovered: false,
      reason: "recovery_error",
    };
  }
};

export const recoverPendingPaymentInitializations = async (
  batchSize = INITIALIZATION_RECOVERY_BATCH_SIZE,
) => {
  if (!Number.isInteger(batchSize) || batchSize < 1 || batchSize > 200) {
    throw new AppError("Invalid initialization recovery batch size", 400);
  }

  const now = new Date();

  const payments = await Payment.find({
    gatewayOrderId: null,
    initializationStatus: { $in: ["processing", "needs_recovery"] },
    initializationLeaseUntil: { $lte: now },
  })
    .select("_id")
    .sort({ initializationStartedAt: 1 })
    .limit(batchSize)
    .lean();

  const results = [];

  for (const payment of payments) {
    try {
      const result = await recoverPaymentInitialization(payment._id);

      results.push({
        paymentId: payment._id,
        ...result,
      });
    } catch (error) {
      logger.error("Payment initialization recovery job failed", {
        paymentId: payment._id.toString(),
        message: error.message,
      });

      results.push({
        paymentId: payment._id,
        recovered: false,
        reason: "recovery_error",
      });
    }
  }

  return {
    processed: results.length,
    recovered: results.filter((item) => item.recovered).length,
    results,
  };
};

export const createPayment = async (userId, orderId, idempotencyKey) => {
  if (!mongoose.isValidObjectId(orderId)) {
    throw new AppError("Invalid order ID", 400);
  }

  if (
    typeof idempotencyKey !== "string" ||
    idempotencyKey.trim().length < 8 ||
    idempotencyKey.trim().length > 128
  ) {
    throw new AppError("A valid Idempotency-Key header is required", 400);
  }

  const normalizedKey = idempotencyKey.trim();

  const order = await Order.findOne({
    _id: orderId,
    user: userId,
  });

  if (!order) {
    throw new AppError("Order not found", 404);
  }

  if (order.payment.method !== "online") {
    throw new AppError("Online payment is not available for this order", 400);
  }

  if (order.payment.status === "paid") {
    throw new AppError("Order payment is already completed", 409);
  }

  if (order.payment.status !== "pending") {
    throw new AppError("Order is not eligible for payment", 409);
  }

  if (order.status === "cancelled" || order.cancelledAt) {
    throw new AppError("Cancelled orders cannot be paid", 409);
  }

  const existingKeyPayment = await Payment.findOne({
    user: userId,
    idempotencyKey: normalizedKey,
  });

  if (existingKeyPayment) {
    if (existingKeyPayment.order.toString() !== orderId.toString()) {
      throw new AppError(
        "Idempotency key has already been used for another order",
        409,
      );
    }

    if (
      existingKeyPayment.status === PAYMENT_STATUSES.FAILED ||
      existingKeyPayment.status === PAYMENT_STATUSES.CANCELLED
    ) {
      throw new AppError(
        "This payment attempt has already ended. Use a new idempotency key to retry.",
        409,
      );
    }

    return {
      ...buildCheckout(existingKeyPayment, order),
      reused: true,
    };
  }

  const activePayment = await Payment.findOne({
    activeOrderKey: orderId.toString(),
  });

  if (activePayment) {
    if (
      activePayment.status === PAYMENT_STATUSES.PENDING ||
      activePayment.status === PAYMENT_STATUSES.AUTHORIZED
    ) {
      return {
        ...buildCheckout(activePayment, order),
        reused: true,
      };
    }

    throw new AppError(
      "An active payment attempt already exists for this order",
      409,
    );
  }

  const razorpay = getRazorpay();
  const amount = convertRupeesToPaise(order.pricing.total);

  const paymentId = new mongoose.Types.ObjectId();
  const gatewayReceipt = generateReceipt(paymentId);
  const initializationLeaseUntil = new Date(
    Date.now() + INITIALIZATION_LEASE_MS,
  );

  let payment;

  try {
    payment = await Payment.create({
      _id: paymentId,
      order: order._id,
      user: userId,
      gateway: "razorpay",
      amount,
      currency: PAYMENT_CURRENCY,
      status: PAYMENT_STATUSES.PENDING,
      idempotencyKey: normalizedKey,
      activeOrderKey: orderId.toString(),
      gatewayReceipt,
      initializationStatus: "processing",
      initializationAttempts: 1,
      initializationStartedAt: new Date(),
      initializationLeaseUntil,
    });
  } catch (error) {
    if (error.code !== 11000) {
      throw error;
    }

    const duplicateKeyPayment = await Payment.findOne({
      user: userId,
      idempotencyKey: normalizedKey,
    });

    if (duplicateKeyPayment) {
      if (duplicateKeyPayment.order.toString() !== orderId.toString()) {
        throw new AppError(
          "Idempotency key has already been used for another order",
          409,
        );
      }

      return {
        ...buildCheckout(duplicateKeyPayment, order),
        reused: true,
      };
    }

    const duplicateActivePayment = await Payment.findOne({
      activeOrderKey: orderId.toString(),
    });

    if (duplicateActivePayment) {
      if (
        duplicateActivePayment.status === PAYMENT_STATUSES.PENDING ||
        duplicateActivePayment.status === PAYMENT_STATUSES.AUTHORIZED
      ) {
        return {
          ...buildCheckout(duplicateActivePayment, order),
          reused: true,
        };
      }
    }

    throw new AppError(
      "A payment attempt already exists for this order. Please retry shortly.",
      409,
    );
  }

  try {
    await upsertPaymentAttempt(payment, PAYMENT_ATTEMPT_STATUSES.INITIATED);
  } catch (error) {
    await updateInitializationRecoveryState(
      payment._id,
      initializationLeaseUntil,
      `Payment attempt creation failed: ${error.message}`,
    );

    logger.error("Unable to create payment attempt record", {
      paymentId: payment._id.toString(),
      message: error.message,
    });

    throw new AppError(
      "Payment initialization needs recovery. Please retry shortly.",
      503,
    );
  }

  try {
    const gatewayOrder = await razorpay.orders.create({
      amount,
      currency: PAYMENT_CURRENCY,
      receipt: gatewayReceipt,
      notes: {
        paymentId: payment._id.toString(),
        orderId: order._id.toString(),
        orderNumber: order.orderNumber,
        userId: userId.toString(),
      },
    });

    const result = await Payment.updateOne(
      {
        _id: payment._id,
        gatewayOrderId: null,
        initializationStatus: "processing",
        initializationLeaseUntil,
      },
      {
        $set: {
          gatewayOrderId: gatewayOrder.id,
          initializationStatus: "completed",
          initializationLeaseUntil: null,
          initializationError: null,
        },
      },
    );

    if (result.modifiedCount !== 1) {
      throw new Error("Payment initialization lease was lost");
    }

    payment.gatewayOrderId = gatewayOrder.id;
    payment.initializationStatus = "completed";
    payment.initializationLeaseUntil = null;
    payment.initializationError = null;

    await upsertPaymentAttempt(payment, PAYMENT_ATTEMPT_STATUSES.PENDING);
  } catch (error) {
    await updateInitializationRecoveryState(
      payment._id,
      initializationLeaseUntil,
      error.message,
    );

    logger.error("Razorpay order initialization needs recovery", {
      paymentId: payment._id.toString(),
      receipt: gatewayReceipt,
      message: error.message,
    });

    throw new AppError(
      "Payment initialization needs recovery. Please retry shortly.",
      503,
    );
  }

  await enqueuePaymentReconciliation(payment._id, 60000);

  return {
    ...buildCheckout(payment, order),
    reused: false,
  };
};

export const verifyPayment = async (userId, payload) => {
  const {
    orderId,
    razorpay_order_id: gatewayOrderId,
    razorpay_payment_id: gatewayPaymentId,
    razorpay_signature: signature,
  } = payload;

  if (!mongoose.isValidObjectId(orderId)) {
    throw new AppError("Invalid order ID", 400);
  }

  const payment = await Payment.findOne({
    order: orderId,
    user: userId,
    gatewayOrderId,
  });

  if (!payment) {
    throw new AppError("Payment record not found", 404);
  }

  if (
    payment.status === PAYMENT_STATUSES.CAPTURED &&
    payment.gatewayPaymentId === gatewayPaymentId
  ) {
    await upsertPaymentAttempt(payment, PAYMENT_ATTEMPT_STATUSES.CAPTURED);

    return serializePayment(payment);
  }

  if (
    payment.status !== PAYMENT_STATUSES.PENDING &&
    payment.status !== PAYMENT_STATUSES.AUTHORIZED
  ) {
    throw new AppError("Payment cannot be verified in its current state", 409);
  }

  if (!verifyRazorpaySignature(gatewayOrderId, gatewayPaymentId, signature)) {
    throw new AppError("Invalid payment signature", 400);
  }

  const razorpay = getRazorpay();

  let gatewayPayment;

  try {
    gatewayPayment = await razorpay.payments.fetch(gatewayPaymentId);
  } catch {
    await enqueuePaymentReconciliation(payment._id, 30000);

    throw new AppError("Unable to verify payment with payment gateway", 502);
  }

  if (
    gatewayPayment.order_id !== gatewayOrderId ||
    gatewayPayment.amount !== payment.amount ||
    gatewayPayment.currency !== payment.currency
  ) {
    throw new AppError("Payment details do not match the order", 400);
  }

  let nextStatus;

  if (gatewayPayment.status === "captured") {
    nextStatus = PAYMENT_STATUSES.CAPTURED;
  } else if (gatewayPayment.status === "authorized") {
    nextStatus = PAYMENT_STATUSES.AUTHORIZED;
  } else if (gatewayPayment.status === "failed") {
    nextStatus = PAYMENT_STATUSES.FAILED;
  } else {
    await enqueuePaymentReconciliation(payment._id, 30000);

    throw new AppError("Payment has not reached a verifiable state", 409);
  }

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const currentPayment = await Payment.findOne({
        _id: payment._id,
        user: userId,
      }).session(session);

      if (!currentPayment) {
        throw new AppError("Payment record not found", 404);
      }

      if (
        currentPayment.status === PAYMENT_STATUSES.CAPTURED &&
        currentPayment.gatewayPaymentId === gatewayPaymentId
      ) {
        await upsertPaymentAttempt(
          currentPayment,
          PAYMENT_ATTEMPT_STATUSES.CAPTURED,
          gatewayPayment,
          session,
        );

        return;
      }

      if (
        currentPayment.status === PAYMENT_STATUSES.CAPTURED &&
        currentPayment.gatewayPaymentId !== gatewayPaymentId
      ) {
        throw new AppError(
          "Payment was captured using a different payment reference",
          409,
        );
      }

      if (!isValidPaymentTransition(currentPayment.status, nextStatus)) {
        throw new AppError("Payment status transition is not allowed", 409);
      }

      const currentOrder = await Order.findOne({
        _id: orderId,
        user: userId,
      }).session(session);

      if (!currentOrder) {
        throw new AppError("Order not found", 404);
      }

      if (
        currentOrder.payment.transactionReference &&
        currentOrder.payment.transactionReference !== gatewayPaymentId
      ) {
        throw new AppError(
          "Order already has a different payment reference",
          409,
        );
      }

      currentPayment.status = nextStatus;
      currentPayment.gatewayPaymentId = gatewayPaymentId;
      currentPayment.gatewaySignature = signature;

      if (nextStatus === PAYMENT_STATUSES.CAPTURED) {
        currentPayment.capturedAmount = gatewayPayment.amount;
        currentPayment.paidAt = currentPayment.paidAt || new Date();
        currentPayment.activeOrderKey = null;

        currentOrder.payment.status = "paid";
        currentOrder.payment.transactionReference = gatewayPaymentId;
        currentOrder.payment.paidAt = currentPayment.paidAt;
      } else if (nextStatus === PAYMENT_STATUSES.FAILED) {
        currentPayment.failedAt = new Date();
        currentPayment.failureReason =
          gatewayPayment.error_description ||
          gatewayPayment.error_reason ||
          "Payment failed";

        currentPayment.activeOrderKey = null;
      }

      await currentPayment.save({ session });

      await upsertPaymentAttempt(
        currentPayment,
        nextStatus === PAYMENT_STATUSES.CAPTURED
          ? PAYMENT_ATTEMPT_STATUSES.CAPTURED
          : nextStatus === PAYMENT_STATUSES.AUTHORIZED
            ? PAYMENT_ATTEMPT_STATUSES.AUTHORIZED
            : PAYMENT_ATTEMPT_STATUSES.FAILED,
        gatewayPayment,
        session,
      );

      if (nextStatus !== PAYMENT_STATUSES.AUTHORIZED) {
        await currentOrder.save({ session });
      }
    });
  } finally {
    await session.endSession();
  }

  const updatedPayment = await Payment.findById(payment._id);

  if (updatedPayment.status === PAYMENT_STATUSES.AUTHORIZED) {
    await enqueuePaymentReconciliation(updatedPayment._id, 30000);
  }

  return serializePayment(updatedPayment);
};

export const getPaymentById = async (paymentId, userId) => {
  if (!mongoose.isValidObjectId(paymentId)) {
    throw new AppError("Invalid payment ID", 400);
  }

  const payment = await Payment.findOne({
    _id: paymentId,
    user: userId,
  });

  if (!payment) {
    throw new AppError("Payment not found", 404);
  }

  return serializePayment(payment);
};

export const getOrderPayment = async (orderId, userId) => {
  if (!mongoose.isValidObjectId(orderId)) {
    throw new AppError("Invalid order ID", 400);
  }

  const order = await Order.findOne({
    _id: orderId,
    user: userId,
  }).select("_id");

  if (!order) {
    throw new AppError("Order not found", 404);
  }

  const payment = await Payment.findOne({
    order: order._id,
    user: userId,
  }).sort({ createdAt: -1 });

  if (!payment) {
    throw new AppError("Payment not found", 404);
  }

  return serializePayment(payment);
};

export const updatePaymentStatus = async (
  payment,
  nextStatus,
  additionalFields = {},
  session = null,
) => {
  if (payment.status !== nextStatus) {
    if (!isValidPaymentTransition(payment.status, nextStatus)) {
      throw new AppError(
        `Invalid payment status transition: ${payment.status} to ${nextStatus}`,
        409,
      );
    }

    Object.assign(payment, additionalFields, {
      status: nextStatus,
    });

    if (
      nextStatus === PAYMENT_STATUSES.FAILED ||
      nextStatus === PAYMENT_STATUSES.CANCELLED ||
      nextStatus === PAYMENT_STATUSES.CAPTURED
    ) {
      payment.activeOrderKey = null;
    }

    await payment.save(session ? { session } : {});
  } else if (Object.keys(additionalFields).length > 0) {
    Object.assign(payment, additionalFields);
    await payment.save(session ? { session } : {});
  }

  const attemptStatusMap = {
    [PAYMENT_STATUSES.PENDING]: PAYMENT_ATTEMPT_STATUSES.PENDING,
    [PAYMENT_STATUSES.AUTHORIZED]: PAYMENT_ATTEMPT_STATUSES.AUTHORIZED,
    [PAYMENT_STATUSES.CAPTURED]: PAYMENT_ATTEMPT_STATUSES.CAPTURED,
    [PAYMENT_STATUSES.FAILED]: PAYMENT_ATTEMPT_STATUSES.FAILED,
    [PAYMENT_STATUSES.CANCELLED]: PAYMENT_ATTEMPT_STATUSES.CANCELLED,
  };

  const attemptStatus = attemptStatusMap[nextStatus];

  if (attemptStatus) {
    await upsertPaymentAttempt(payment, attemptStatus, {}, session);
  }

  return payment;
};
