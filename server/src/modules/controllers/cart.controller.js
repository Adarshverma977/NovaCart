import {
  getCart,
  addCartItem,
  updateCartItemQuantity,
  removeCartItem,
  clearCart,
} from "../services/cart.service.js";
import { sendSuccess } from "../../shared/utils/response.util.js";

export const getCartController = async (req, res) => {
  const cart = await getCart(req.user._id);

  return sendSuccess(res, {
    message: "Cart retrieved successfully",
    data: cart,
  });
};

export const addCartItemController = async (req, res) => {
  const cart = await addCartItem(req.user._id, req.validated.body);

  return sendSuccess(res, {
    statusCode: 201,
    message: "Item added to cart successfully",
    data: cart,
  });
};

export const updateCartItemController = async (req, res) => {
  const cart = await updateCartItemQuantity(req.user._id, req.validated.body);

  return sendSuccess(res, {
    message: "Cart item quantity updated successfully",
    data: cart,
  });
};

export const removeCartItemController = async (req, res) => {
  const cart = await removeCartItem(req.user._id, req.validated.body);

  return sendSuccess(res, {
    message: "Cart item removed successfully",
    data: cart,
  });
};

export const clearCartController = async (req, res) => {
  const cart = await clearCart(req.user._id);

  return sendSuccess(res, {
    message: "Cart cleared successfully",
    data: cart,
  });
};
