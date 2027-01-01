import mongoose from "mongoose";
import { PAYMENT_STATUSES } from "../constants/payment.constants.js";

const paymentSchema = new mongoose.Schema(
  {
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    gateway: {
      type: String,
      enum: ["razorpay"],
      default: "razorpay",
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isSafeInteger,
        message: "Payment amount must be a safe integer in paise",
      },
    },
    currency: {
      type: String,
      default: "INR",
      uppercase: true,
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(PAYMENT_STATUSES),
      default: PAYMENT_STATUSES.PENDING,
      required: true,
    },
    gatewayReceipt: {
      type: String,
      default: null,
      trim: true,
      maxlength: 40,
      select: false,
    },
    gatewayOrderId: {
      type: String,
      default: null,
    },
    gatewayPaymentId: {
      type: String,
      default: null,
    },
    gatewaySignature: {
      type: String,
      default: null,
      select: false,
    },
    capturedAmount: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isSafeInteger,
        message: "Captured amount must be a safe integer in paise",
      },
    },
    refundedAmount: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isSafeInteger,
        message: "Refunded amount must be a safe integer in paise",
      },
    },
    failureReason: {
      type: String,
      default: null,
      maxlength: 1000,
    },
    paidAt: {
      type: Date,
      default: null,
    },
    failedAt: {
      type: Date,
      default: null,
    },
    idempotencyKey: {
      type: String,
      default: null,
      trim: true,
      maxlength: 128,
    },
    activeOrderKey: {
      type: String,
      default: null,
    },
    initializationStatus: {
      type: String,
      enum: ["not_started", "processing", "completed", "needs_recovery"],
      default: "not_started",
    },
    initializationAttempts: {
      type: Number,
      default: 0,
      min: 0,
      validate: Number.isSafeInteger,
    },
    initializationStartedAt: {
      type: Date,
      default: null,
    },
    initializationLeaseUntil: {
      type: Date,
      default: null,
    },
    initializationError: {
      type: String,
      default: null,
      maxlength: 1000,
    },
    lastReconciledAt: {
      type: Date,
      default: null,
    },
    nextReconciliationAt: {
      type: Date,
      default: null,
    },
    reconciliationAttempts: {
      type: Number,
      default: 0,
      min: 0,
      validate: Number.isSafeInteger,
    },
    reconciliationLeaseUntil: {
      type: Date,
      default: null,
    },
    lastReconciliationError: {
      type: String,
      default: null,
      maxlength: 1000,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

paymentSchema.index(
  { gatewayReceipt: 1 },
  {
    unique: true,
    partialFilterExpression: {
      gatewayReceipt: { $type: "string" },
    },
  },
);

paymentSchema.index(
  { gatewayOrderId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      gatewayOrderId: { $type: "string" },
    },
  },
);

paymentSchema.index(
  { gatewayPaymentId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      gatewayPaymentId: { $type: "string" },
    },
  },
);

paymentSchema.index(
  { user: 1, idempotencyKey: 1 },
  {
    unique: true,
    partialFilterExpression: {
      idempotencyKey: { $type: "string" },
    },
  },
);

paymentSchema.index(
  { activeOrderKey: 1 },
  {
    unique: true,
    partialFilterExpression: {
      activeOrderKey: { $type: "string" },
    },
  },
);

paymentSchema.index({ order: 1, createdAt: -1 });
paymentSchema.index({ status: 1, createdAt: -1 });

paymentSchema.index({
  initializationStatus: 1,
  initializationLeaseUntil: 1,
});

paymentSchema.index({
  initializationStatus: 1,
  initializationLeaseUntil: 1,
  initializationAttempts: 1,
});

paymentSchema.index({
  status: 1,
  nextReconciliationAt: 1,
  reconciliationLeaseUntil: 1,
});

const Payment = mongoose.model("Payment", paymentSchema);

export default Payment;
