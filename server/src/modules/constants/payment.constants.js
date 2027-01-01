export const PAYMENT_STATUSES = Object.freeze({
  PENDING: "pending",
  AUTHORIZED: "authorized",
  CAPTURED: "captured",
  FAILED: "failed",
  CANCELLED: "cancelled",
  REFUND_PENDING: "refund_pending",
  PARTIALLY_REFUNDED: "partially_refunded",
  REFUNDED: "refunded",
});

export const PAYMENT_TRANSITIONS = Object.freeze({
  pending: ["authorized", "captured", "failed", "cancelled"],
  authorized: ["captured", "failed", "cancelled"],
  captured: ["refund_pending", "partially_refunded", "refunded"],
  failed: [],
  cancelled: [],
  refund_pending: ["partially_refunded", "refunded", "captured"],
  partially_refunded: ["refund_pending", "refunded"],
  refunded: [],
});

export const isValidPaymentTransition = (currentStatus, nextStatus) => {
  return PAYMENT_TRANSITIONS[currentStatus]?.includes(nextStatus) ?? false;
};

export const PAYMENT_GATEWAY = "razorpay";

export const PAYMENT_CURRENCY = "INR";
