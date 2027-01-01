import { Router } from "express";
import {
  createPaymentController,
  getPaymentController,
  getOrderPaymentController,
  verifyPaymentController,
} from "../controllers/payment.controller.js";
import {
  createPaymentSchema,
  getPaymentSchema,
  getOrderPaymentSchema,
  verifyPaymentSchema,
} from "../validations/payment.validation.js";
import protect from "../../middlewares/auth.middleware.js";
import authorize from "../../middlewares/authorize.middleware.js";
import validate from "../../middlewares/validate.middleware.js";
import asyncHandler from "../../shared/utils/asyncHandler.js";

const router = Router();

router.use(protect);
router.use(authorize("customer"));

router.post(
  "/",
  validate(createPaymentSchema),
  asyncHandler(createPaymentController),
);

router.post(
  "/verify",
  validate(verifyPaymentSchema),
  asyncHandler(verifyPaymentController),
);

router.get(
  "/order/:orderId",
  validate(getOrderPaymentSchema),
  asyncHandler(getOrderPaymentController),
);

router.get(
  "/:paymentId",
  validate(getPaymentSchema),
  asyncHandler(getPaymentController),
);

export default router;
