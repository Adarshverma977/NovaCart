import { Router } from "express";
import {
  getSellerInventoryController,
  getAdminInventoryController,
  adjustStockController,
  updateStockThresholdController,
  getStockMovementsController,
} from "../controllers/inventory.controller.js";
import {
  getInventorySchema,
  getAdminInventorySchema,
  adjustStockSchema,
  updateStockThresholdSchema,
  getStockMovementsSchema,
} from "../validations/inventory.validation.js";
import protect from "../../middlewares/auth.middleware.js";
import authorize from "../../middlewares/authorize.middleware.js";
import requireApprovedSeller from "../../middlewares/approved-seller.middleware.js";
import validate from "../../middlewares/validate.middleware.js";
import asyncHandler from "../../shared/utils/asyncHandler.js";

const router = Router();

router.use(protect);

router.get(
  "/admin",
  authorize("admin"),
  validate(getAdminInventorySchema),
  asyncHandler(getAdminInventoryController),
);

router.use(authorize("seller"), requireApprovedSeller);

router.get(
  "/",
  validate(getInventorySchema),
  asyncHandler(getSellerInventoryController),
);

router.patch(
  "/:sku/stock",
  validate(adjustStockSchema),
  asyncHandler(adjustStockController),
);

router.patch(
  "/:sku/threshold",
  validate(updateStockThresholdSchema),
  asyncHandler(updateStockThresholdController),
);

router.get(
  "/:sku/movements",
  validate(getStockMovementsSchema),
  asyncHandler(getStockMovementsController),
);

export default router;
