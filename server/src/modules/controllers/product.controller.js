import {
  createProduct,
  getSellerProducts,
  getPublicProducts,
  getProductById,
  updateProduct,
  submitProductForReview,
  reviewProduct,
  deleteProduct,
  uploadProductImages,
  removeProductImage,
} from "../services/product.service.js";
import { sendSuccess } from "../../shared/utils/response.util.js";
import AppError from "../../shared/errors/AppError.js";

export const createProductController = async (req, res) => {
  const product = await createProduct(req.user._id, req.validated.body);

  return sendSuccess(res, {
    statusCode: 201,
    message: "Product created successfully",
    data: product,
  });
};

export const getSellerProductsController = async (req, res) => {
  const result = await getSellerProducts(req.user._id, req.validated.query);

  return sendSuccess(res, {
    message: "Seller products retrieved successfully",
    data: result.products,
    meta: result.pagination,
  });
};

export const getPublicProductsController = async (req, res) => {
  const result = await getPublicProducts(req.validated.query);

  return sendSuccess(res, {
    message: "Products retrieved successfully",
    data: result.products,
    meta: result.pagination,
  });
};

export const getProductController = async (req, res) => {
  const product = await getProductById(
    req.validated.params.productId,
    req.user?.role === "seller" ? req.user._id : null,
  );

  if (
    product.status !== "active" &&
    req.user?.role !== "admin" &&
    product.seller._id.toString() !== req.user?._id.toString()
  ) {
    throw new AppError("Product not found", 404);
  }

  return sendSuccess(res, {
    message: "Product retrieved successfully",
    data: product,
  });
};

export const updateProductController = async (req, res) => {
  const product = await updateProduct(
    req.validated.params.productId,
    req.user._id,
    req.validated.body,
  );

  return sendSuccess(res, {
    message: "Product updated successfully",
    data: product,
  });
};

export const submitProductForReviewController = async (req, res) => {
  const product = await submitProductForReview(
    req.validated.params.productId,
    req.user._id,
  );

  return sendSuccess(res, {
    message: "Product submitted for review successfully",
    data: product,
  });
};

export const reviewProductController = async (req, res) => {
  const product = await reviewProduct(
    req.validated.params.productId,
    req.validated.body.status,
    req.validated.body.rejectionReason,
  );

  return sendSuccess(res, {
    message: "Product review completed successfully",
    data: product,
  });
};

export const deleteProductController = async (req, res) => {
  await deleteProduct(req.validated.params.productId, req.user._id);

  return sendSuccess(res, {
    message: "Product deleted successfully",
  });
};

export const uploadProductImagesController = async (req, res) => {
  const images = await uploadProductImages(
    req.params.productId,
    req.user._id,
    req.files,
  );

  return sendSuccess(res, {
    statusCode: 201,
    message: "Product images uploaded successfully",
    data: images,
  });
};

export const removeProductImageController = async (req, res) => {
  const images = await removeProductImage(
    req.validated.params.productId,
    req.user._id,
    req.validated.body.fileId,
  );

  return sendSuccess(res, {
    message: "Product image removed successfully",
    data: images,
  });
};
