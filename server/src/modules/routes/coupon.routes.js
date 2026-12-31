import { Router } from "express";
import {
  createCouponController,
  getCouponsController,
  getCouponByIdController,
  updateCouponController,
  deactivateCouponController,
  validateCouponController,
  getMyCouponRedemptionsController,
} from "../controllers/coupon.controller.js";
import {
  createCouponSchema,
  updateCouponSchema,
  getCouponSchema,
  getCouponsSchema,
  validateCouponSchema,
  getMyCouponRedemptionsSchema,
} from "../validations/coupon.validation.js";
import protect from "../../middlewares/auth.middleware.js";
import authorize from "../../middlewares/authorize.middleware.js";
import requireApprovedSeller from "../../middlewares/approved-seller.middleware.js";
import validate from "../../middlewares/validate.middleware.js";
import asyncHandler from "../../shared/utils/asyncHandler.js";

const router = Router();

router.use(protect);

router.post(
  "/validate",
  validate(validateCouponSchema),
  asyncHandler(validateCouponController),
);

router.get(
  "/my-redemptions",
  validate(getMyCouponRedemptionsSchema),
  asyncHandler(getMyCouponRedemptionsController),
);

router.use("/admin", authorize("admin"));

router.post(
  "/admin",
  validate(createCouponSchema),
  asyncHandler(createCouponController),
);

router.get(
  "/admin",
  validate(getCouponsSchema),
  asyncHandler(getCouponsController),
);

router.get(
  "/admin/:couponId",
  validate(getCouponSchema),
  asyncHandler(getCouponByIdController),
);

router.patch(
  "/admin/:couponId",
  validate(updateCouponSchema),
  asyncHandler(updateCouponController),
);

router.delete(
  "/admin/:couponId",
  validate(getCouponSchema),
  asyncHandler(deactivateCouponController),
);

router.use("/seller", authorize("seller"), requireApprovedSeller);

router.post(
  "/seller",
  validate(createCouponSchema),
  asyncHandler(createCouponController),
);

router.get(
  "/seller",
  validate(getCouponsSchema),
  asyncHandler(getCouponsController),
);

router.get(
  "/seller/:couponId",
  validate(getCouponSchema),
  asyncHandler(getCouponByIdController),
);

router.patch(
  "/seller/:couponId",
  validate(updateCouponSchema),
  asyncHandler(updateCouponController),
);

router.delete(
  "/seller/:couponId",
  validate(getCouponSchema),
  asyncHandler(deactivateCouponController),
);

export default router;
