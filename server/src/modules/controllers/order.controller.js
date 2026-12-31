import {
  createOrder,
  getMyOrders,
  getOrderById,
  cancelOrder,
  getSellerOrders,
  updateSellerOrderItemStatus,
  getAdminOrders,
} from "../services/order.service.js";
import { sendSuccess } from "../../shared/utils/response.util.js";

export const createOrderController = async (req, res) => {
  const order = await createOrder(req.user._id, req.validated.body);

  return sendSuccess(res, {
    statusCode: 201,
    message: "Order placed successfully",
    data: order,
  });
};

export const getMyOrdersController = async (req, res) => {
  const result = await getMyOrders(req.user._id, req.validated.query);

  return sendSuccess(res, {
    message: "Orders retrieved successfully",
    data: result,
  });
};

export const getOrderByIdController = async (req, res) => {
  const order = await getOrderById(
    req.validated.params.orderId,
    req.user._id,
    req.user.role,
  );

  return sendSuccess(res, {
    message: "Order retrieved successfully",
    data: order,
  });
};

export const cancelOrderController = async (req, res) => {
  const result = await cancelOrder(
    req.validated.params.orderId,
    req.user._id,
    req.validated.body.reason,
  );

  return sendSuccess(res, {
    message: "Order cancellation processed successfully",
    data: result,
  });
};

export const getSellerOrdersController = async (req, res) => {
  const result = await getSellerOrders(req.user._id, req.validated.query);

  return sendSuccess(res, {
    message: "Seller orders retrieved successfully",
    data: result,
  });
};

export const updateSellerOrderItemStatusController = async (req, res) => {
  const order = await updateSellerOrderItemStatus(
    req.validated.params.orderId,
    req.validated.params.itemId,
    req.user._id,
    req.validated.body.status,
  );

  return sendSuccess(res, {
    message: "Order item status updated successfully",
    data: order,
  });
};

export const getAdminOrdersController = async (req, res) => {
  const result = await getAdminOrders(req.validated.query);

  return sendSuccess(res, {
    message: "Admin orders retrieved successfully",
    data: result,
  });
};
