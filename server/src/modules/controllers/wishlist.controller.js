import {
  getWishlist,
  addWishlistProduct,
  removeWishlistProduct,
  clearWishlist,
} from "../services/wishlist.service.js";
import { sendSuccess } from "../../shared/utils/response.util.js";

export const getWishlistController = async (req, res) => {
  const wishlist = await getWishlist(req.user._id);

  return sendSuccess(res, {
    message: "Wishlist retrieved successfully",
    data: wishlist,
  });
};

export const addWishlistProductController = async (req, res) => {
  const wishlist = await addWishlistProduct(
    req.user._id,
    req.validated.body.productId,
  );

  return sendSuccess(res, {
    statusCode: 201,
    message: "Product added to wishlist successfully",
    data: wishlist,
  });
};

export const removeWishlistProductController = async (req, res) => {
  const wishlist = await removeWishlistProduct(
    req.user._id,
    req.validated.body.productId,
  );

  return sendSuccess(res, {
    message: "Product removed from wishlist successfully",
    data: wishlist,
  });
};

export const clearWishlistController = async (req, res) => {
  const wishlist = await clearWishlist(req.user._id);

  return sendSuccess(res, {
    message: "Wishlist cleared successfully",
    data: wishlist,
  });
};
