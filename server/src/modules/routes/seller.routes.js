import { Router } from "express";
import {
  createSellerController,
  getMySellerController,
  updateSellerController,
  getPublicSellerController,
  getSellerApplicationsController,
  reviewSellerController,
  suspendSellerController,
} from "../controllers/seller.controller.js";
import {
  createSellerSchema,
  updateSellerSchema,
  getPublicSellerSchema,
  getSellerApplicationsSchema,
  reviewSellerSchema,
  suspendSellerSchema,
} from "../validations/seller.validation.js";
import protect from "../../middlewares/auth.middleware.js";
import authorize from "../../middlewares/authorize.middleware.js";
import validate from "../../middlewares/validate.middleware.js";
import asyncHandler from "../../shared/utils/asyncHandler.js";

const router = Router();

router.get(
  "/store/:slug",
  validate(getPublicSellerSchema),
  asyncHandler(getPublicSellerController),
);

router.use(protect);

router.post(
  "/",
  authorize("seller"),
  validate(createSellerSchema),
  asyncHandler(createSellerController),
);

router.get("/me", authorize("seller"), asyncHandler(getMySellerController));

router.patch(
  "/me",
  authorize("seller"),
  validate(updateSellerSchema),
  asyncHandler(updateSellerController),
);

router.get(
  "/admin/applications",
  authorize("admin"),
  validate(getSellerApplicationsSchema),
  asyncHandler(getSellerApplicationsController),
);

router.patch(
  "/admin/:sellerId/review",
  authorize("admin"),
  validate(reviewSellerSchema),
  asyncHandler(reviewSellerController),
);

router.patch(
  "/admin/:sellerId/suspend",
  authorize("admin"),
  validate(suspendSellerSchema),
  asyncHandler(suspendSellerController),
);

export default router;
