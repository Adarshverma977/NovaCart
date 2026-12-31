import { Router } from "express";
import {
  createProductController,
  getSellerProductsController,
  getPublicProductsController,
  getProductController,
  updateProductController,
  submitProductForReviewController,
  reviewProductController,
  deleteProductController,
  uploadProductImagesController,
  removeProductImageController,
} from "../controllers/product.controller.js";
import {
  createProductSchema,
  updateProductSchema,
  getProductSchema,
  getSellerProductsSchema,
  getPublicProductsSchema,
  submitProductForReviewSchema,
  reviewProductSchema,
  removeProductImageSchema,
} from "../validations/product.validation.js";
import protect, { optionalProtect } from "../../middlewares/auth.middleware.js";
import authorize from "../../middlewares/authorize.middleware.js";
import validate from "../../middlewares/validate.middleware.js";
import asyncHandler from "../../shared/utils/asyncHandler.js";
import { uploadProductImages } from "../../middlewares/upload.middleware.js";
import requireApprovedSeller from "../../middlewares/approved-seller.middleware.js";

const router = Router();

router.get(
  "/",
  validate(getPublicProductsSchema),
  asyncHandler(getPublicProductsController),
);

router.get(
  "/mine",
  protect,
  authorize("seller"),
  validate(getSellerProductsSchema),
  asyncHandler(getSellerProductsController),
);

router.post(
  "/",
  protect,
  authorize("seller"),
  requireApprovedSeller,
  validate(createProductSchema),
  asyncHandler(createProductController),
);

router.post(
  "/:productId/images",
  protect,
  authorize("seller"),
  requireApprovedSeller,
  validate(getProductSchema),
  uploadProductImages,
  asyncHandler(uploadProductImagesController),
);

router.delete(
  "/:productId/images",
  protect,
  authorize("seller"),
  requireApprovedSeller,
  validate(removeProductImageSchema),
  asyncHandler(removeProductImageController),
);

router.post(
  "/:productId/submit-review",
  protect,
  authorize("seller"),
  requireApprovedSeller,
  validate(submitProductForReviewSchema),
  asyncHandler(submitProductForReviewController),
);

router.patch(
  "/:productId/review",
  protect,
  authorize("admin"),
  validate(reviewProductSchema),
  asyncHandler(reviewProductController),
);

router.patch(
  "/:productId",
  protect,
  authorize("seller"),
  requireApprovedSeller,
  validate(updateProductSchema),
  asyncHandler(updateProductController),
);

router.delete(
  "/:productId",
  protect,
  authorize("seller"),
  requireApprovedSeller,
  validate(getProductSchema),
  asyncHandler(deleteProductController),
);

router.get(
  "/:productId",
  optionalProtect,
  validate(getProductSchema),
  asyncHandler(getProductController),
);

export default router;
