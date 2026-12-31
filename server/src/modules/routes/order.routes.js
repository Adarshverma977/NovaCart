import { Router } from "express";
import {
  createOrderController,
  getMyOrdersController,
  getOrderByIdController,
  cancelOrderController,
  getSellerOrdersController,
  updateSellerOrderItemStatusController,
  getAdminOrdersController,
} from "../controllers/order.controller.js";
import {
  createOrderSchema,
  getMyOrdersSchema,
  getOrderByIdSchema,
  cancelOrderSchema,
  getSellerOrdersSchema,
  updateSellerOrderItemStatusSchema,
  getAdminOrdersSchema,
} from "../validations/order.validation.js";
import protect from "../../middlewares/auth.middleware.js";
import authorize from "../../middlewares/authorize.middleware.js";
import requireApprovedSeller from "../../middlewares/approved-seller.middleware.js";
import validate from "../../middlewares/validate.middleware.js";
import asyncHandler from "../../shared/utils/asyncHandler.js";

const router = Router();

router.use(protect);

router.post(
  "/",
  authorize("customer"),
  validate(createOrderSchema),
  asyncHandler(createOrderController),
);

router.get(
  "/my",
  authorize("customer"),
  validate(getMyOrdersSchema),
  asyncHandler(getMyOrdersController),
);

router.get(
  "/seller",
  authorize("seller"),
  requireApprovedSeller,
  validate(getSellerOrdersSchema),
  asyncHandler(getSellerOrdersController),
);

router.patch(
  "/:orderId/items/:itemId/status",
  authorize("seller"),
  requireApprovedSeller,
  validate(updateSellerOrderItemStatusSchema),
  asyncHandler(updateSellerOrderItemStatusController),
);

router.get(
  "/admin",
  authorize("admin"),
  validate(getAdminOrdersSchema),
  asyncHandler(getAdminOrdersController),
);

router.get(
  "/:orderId",
  validate(getOrderByIdSchema),
  asyncHandler(getOrderByIdController),
);

router.patch(
  "/:orderId/cancel",
  authorize("customer"),
  validate(cancelOrderSchema),
  asyncHandler(cancelOrderController),
);

export default router;
