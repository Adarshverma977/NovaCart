import mongoose from "mongoose";

const paymentWebhookEventSchema = new mongoose.Schema(
  {
    eventId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      maxlength: 255,
    },
    eventType: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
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
    payload: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
      select: false,
    },
    status: {
      type: String,
      enum: ["received", "processing", "processed", "failed"],
      default: "received",
      required: true,
    },
    failureReason: {
      type: String,
      default: null,
      maxlength: 1000,
    },
    processedAt: {
      type: Date,
      default: null,
    },
    processingStartedAt: {
      type: Date,
      default: null,
    },
    processingLeaseUntil: {
      type: Date,
      default: null,
    },
    attempts: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isSafeInteger,
        message: "Webhook attempts must be a safe integer",
      },
    },
    lastAttemptAt: {
      type: Date,
      default: null,
    },
    nextAttemptAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

paymentWebhookEventSchema.index({ eventId: 1 }, { unique: true });

paymentWebhookEventSchema.index({
  status: 1,
  createdAt: 1,
});

paymentWebhookEventSchema.index({
  gatewayOrderId: 1,
  createdAt: -1,
});

paymentWebhookEventSchema.index({
  gatewayPaymentId: 1,
  createdAt: -1,
});

paymentWebhookEventSchema.index({
  status: 1,
  processingLeaseUntil: 1,
  nextAttemptAt: 1,
});

const PaymentWebhookEvent = mongoose.model(
  "PaymentWebhookEvent",
  paymentWebhookEventSchema,
);

export default PaymentWebhookEvent;
