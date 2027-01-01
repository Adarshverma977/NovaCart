import { handlePaymentWebhook } from "../services/payment-webhook.service.js";

export const paymentWebhookController = async (req, res) => {
  await handlePaymentWebhook(
    req.body,
    req.get("x-razorpay-signature"),
    req.get("x-razorpay-event-id"),
  );

  return res.status(200).json({
    success: true,
    message: "Webhook received successfully",
  });
};
