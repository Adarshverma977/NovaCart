import {
  createPayment,
  getPaymentById,
  getOrderPayment,
  verifyPayment,
} from "../services/payment.service.js";
import { sendSuccess } from "../../shared/utils/response.util.js";

export const createPaymentController = async (req, res) => {
  const idempotencyKey = req.get("Idempotency-Key")?.trim() || undefined;

  const result = await createPayment(
    req.user._id,
    req.validated.body.orderId,
    idempotencyKey,
  );

  return sendSuccess(res, {
    statusCode: result.reused ? 200 : 201,
    message: result.reused
      ? "Existing payment reused successfully"
      : "Payment initialized successfully",
    data: result,
  });
};

export const getPaymentController = async (req, res) => {
  const payment = await getPaymentById(
    req.validated.params.paymentId,
    req.user._id,
  );

  return sendSuccess(res, {
    message: "Payment retrieved successfully",
    data: payment,
  });
};

export const getOrderPaymentController = async (req, res) => {
  const payment = await getOrderPayment(
    req.validated.params.orderId,
    req.user._id,
  );

  return sendSuccess(res, {
    message: "Order payment retrieved successfully",
    data: payment,
  });
};

export const verifyPaymentController = async (req, res) => {
  const payment = await verifyPayment(req.user._id, req.validated.body);

  return sendSuccess(res, {
    message: "Payment verification completed successfully",
    data: payment,
  });
};
