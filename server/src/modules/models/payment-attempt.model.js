import mongoose from "mongoose";

const PAYMENT_ATTEMPT_STATUSES = Object.freeze({
  INITIATED: "initiated",
  PENDING: "pending",
  AUTHORIZED: "authorized",
  CAPTURED: "captured",
  FAILED: "failed",
  CANCELLED: "cancelled",
});

const paymentAttemptSchema = new mongoose.Schema(
  {
    payment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Payment",
      required: true,
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    attemptNumber: {
      type: Number,
      required: true,
      min: 1,
      validate: Number.isSafeInteger,
    },
    gateway: {
      type: String,
      enum: ["razorpay"],
      default: "razorpay",
      required: true,
    },
    gatewayOrderId: {
      type: String,
      default: null,
      trim: true,
    },
    gatewayPaymentId: {
      type: String,
      default: null,
      trim: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isSafeInteger,
        message: "Attempt amount must be a safe integer in paise",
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
      enum: Object.values(PAYMENT_ATTEMPT_STATUSES),
      default: PAYMENT_ATTEMPT_STATUSES.INITIATED,
      required: true,
    },
    failureReason: {
      type: String,
      default: null,
      maxlength: 1000,
    },
    gatewayErrorCode: {
      type: String,
      default: null,
      maxlength: 150,
    },
    gatewayErrorDescription: {
      type: String,
      default: null,
      maxlength: 1000,
    },
    initiatedAt: {
      type: Date,
      default: Date.now,
      required: true,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
      select: false,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

paymentAttemptSchema.index({ payment: 1, attemptNumber: 1 }, { unique: true });

paymentAttemptSchema.index(
  { gatewayPaymentId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      gatewayPaymentId: { $type: "string" },
    },
  },
);

paymentAttemptSchema.index({ order: 1, createdAt: -1 });
paymentAttemptSchema.index({ user: 1, createdAt: -1 });
paymentAttemptSchema.index({ payment: 1, status: 1 });

const PaymentAttempt = mongoose.model("PaymentAttempt", paymentAttemptSchema);

export { PAYMENT_ATTEMPT_STATUSES };
export default PaymentAttempt;
