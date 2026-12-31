import {
  createCoupon,
  getCoupons,
  getCouponById,
  updateCoupon,
  deactivateCoupon,
  validateCoupon,
  getMyCouponRedemptions,
} from "../services/coupon.service.js";
import { sendSuccess } from "../../shared/utils/response.util.js";

export const createCouponController = async (req, res) => {
  const coupon = await createCoupon(
    req.user._id,
    req.user.role,
    req.validated.body,
  );

  return sendSuccess(res, {
    statusCode: 201,
    message: "Coupon created successfully",
    data: coupon,
  });
};

export const getCouponsController = async (req, res) => {
  const result = await getCoupons(
    req.user._id,
    req.user.role,
    req.validated.query,
  );

  return sendSuccess(res, {
    message: "Coupons retrieved successfully",
    data: result,
  });
};

export const getCouponByIdController = async (req, res) => {
  const coupon = await getCouponById(
    req.validated.params.couponId,
    req.user._id,
    req.user.role,
  );

  return sendSuccess(res, {
    message: "Coupon retrieved successfully",
    data: coupon,
  });
};

export const updateCouponController = async (req, res) => {
  const coupon = await updateCoupon(
    req.validated.params.couponId,
    req.user._id,
    req.user.role,
    req.validated.body,
  );

  return sendSuccess(res, {
    message: "Coupon updated successfully",
    data: coupon,
  });
};

export const deactivateCouponController = async (req, res) => {
  const coupon = await deactivateCoupon(
    req.validated.params.couponId,
    req.user._id,
    req.user.role,
  );

  return sendSuccess(res, {
    message: "Coupon deactivated successfully",
    data: coupon,
  });
};

export const validateCouponController = async (req, res) => {
  const result = await validateCoupon(req.user._id, req.validated.body);

  return sendSuccess(res, {
    message: "Coupon applied successfully",
    data: result,
  });
};

export const getMyCouponRedemptionsController = async (req, res) => {
  const result = await getMyCouponRedemptions(
    req.user._id,
    req.validated.query,
  );

  return sendSuccess(res, {
    message: "Coupon redemption history retrieved successfully",
    data: result,
  });
};
