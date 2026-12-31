import mongoose from "mongoose";
import Coupon from "../models/coupon.model.js";
import CouponRedemption from "../models/coupon-redemption.model.js";
import Product from "../models/product.model.js";
import AppError from "../../shared/errors/AppError.js";

const getPagination = (page, limit, total) => {
  const totalPages = Math.ceil(total / limit);

  return {
    page,
    limit,
    total,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1 && total > 0,
  };
};

const normalizeCouponData = (data) => ({
  ...data,
  code: data.code?.trim().toUpperCase(),
});

const validateCouponConfiguration = (data, role) => {
  if (data.discountType === "percentage" && data.discountValue > 100) {
    throw new AppError("Percentage discount cannot exceed 100", 400);
  }

  if (
    data.discountType === "fixed" &&
    data.maximumDiscount !== null &&
    data.maximumDiscount !== undefined
  ) {
    throw new AppError(
      "Maximum discount is only applicable to percentage coupons",
      400,
    );
  }

  if (data.expiresAt <= data.startsAt) {
    throw new AppError("Expiry date must be after start date", 400);
  }

  if (role === "seller") {
    const productIds = [
      ...(data.applicableProducts ?? []),
      ...(data.excludedProducts ?? []),
    ];

    if (productIds.length) {
      return Product.countDocuments({
        _id: { $in: productIds },
        seller: data.seller,
      }).then((count) => {
        if (count !== new Set(productIds).size) {
          throw new AppError(
            "Coupon contains products that do not belong to you",
            403,
          );
        }
      });
    }
  }
};

const getCouponOwnershipFilter = (userId, role) =>
  role === "admin"
    ? { ownerType: "platform", seller: null }
    : { ownerType: "seller", seller: userId };

export const createCoupon = async (userId, role, couponData) => {
  const data = normalizeCouponData(couponData);

  const ownerType = role === "admin" ? "platform" : "seller";

  const configuration = {
    ...data,
    ownerType,
    seller: ownerType === "seller" ? userId : null,
  };

  await validateCouponConfiguration(configuration, role);

  try {
    const coupon = await Coupon.create(configuration);
    return coupon;
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError("Coupon code already exists", 409);
    }

    throw error;
  }
};

export const getCoupons = async (
  userId,
  role,
  { page = 1, limit = 20, search, isActive = "all" } = {},
) => {
  const filter = getCouponOwnershipFilter(userId, role);

  if (isActive !== "all") {
    filter.isActive = isActive === "true";
  }

  if (search) {
    filter.$or = [
      { code: { $regex: search, $options: "i" } },
      { title: { $regex: search, $options: "i" } },
    ];
  }

  const skip = (page - 1) * limit;

  const [coupons, total] = await Promise.all([
    Coupon.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Coupon.countDocuments(filter),
  ]);

  return {
    coupons,
    pagination: getPagination(page, limit, total),
  };
};

export const getCouponById = async (couponId, userId, role) => {
  const coupon = await Coupon.findOne({
    _id: couponId,
    ...getCouponOwnershipFilter(userId, role),
  }).lean();

  if (!coupon) {
    throw new AppError("Coupon not found", 404);
  }

  return coupon;
};

export const updateCoupon = async (couponId, userId, role, updateData) => {
  const filter = {
    _id: couponId,
    ...getCouponOwnershipFilter(userId, role),
  };

  const coupon = await Coupon.findOne(filter);

  if (!coupon) {
    throw new AppError("Coupon not found", 404);
  }

  const mergedData = {
    ...coupon.toObject(),
    ...normalizeCouponData(updateData),
    seller: coupon.seller,
  };

  await validateCouponConfiguration(mergedData, role);

  if (
    updateData.usageLimit !== undefined &&
    updateData.usageLimit !== null &&
    updateData.usageLimit < coupon.usageCount
  ) {
    throw new AppError(
      "Usage limit cannot be lower than the number of existing redemptions",
      400,
    );
  }

  Object.assign(coupon, normalizeCouponData(updateData));

  try {
    await coupon.save();
    return coupon;
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError("Coupon code already exists", 409);
    }

    throw error;
  }
};

export const deactivateCoupon = async (couponId, userId, role) => {
  const coupon = await Coupon.findOneAndUpdate(
    {
      _id: couponId,
      ...getCouponOwnershipFilter(userId, role),
    },
    {
      $set: { isActive: false },
    },
    {
      new: true,
    },
  );

  if (!coupon) {
    throw new AppError("Coupon not found", 404);
  }

  return coupon;
};

const calculateDiscount = (coupon, eligibleSubtotal) => {
  let discount =
    coupon.discountType === "percentage"
      ? (eligibleSubtotal * coupon.discountValue) / 100
      : coupon.discountValue;

  if (coupon.discountType === "percentage" && coupon.maximumDiscount !== null) {
    discount = Math.min(discount, coupon.maximumDiscount);
  }

  return Math.min(Math.round(discount * 100) / 100, eligibleSubtotal);
};

export const validateCoupon = async (userId, { code, items }) => {
  const coupon = await Coupon.findOne({
    code: code.toUpperCase(),
    isActive: true,
  }).lean();

  if (!coupon) {
    throw new AppError("Invalid or inactive coupon", 404);
  }

  const now = new Date();

  if (now < coupon.startsAt) {
    throw new AppError("Coupon is not active yet", 400);
  }

  if (now > coupon.expiresAt) {
    throw new AppError("Coupon has expired", 400);
  }

  if (coupon.usageLimit !== null && coupon.usageCount >= coupon.usageLimit) {
    throw new AppError("Coupon usage limit reached", 409);
  }

  const userUsageCount = await CouponRedemption.countDocuments({
    coupon: coupon._id,
    user: userId,
    status: { $in: ["reserved", "redeemed"] },
  });

  if (userUsageCount >= coupon.perUserLimit) {
    throw new AppError("You have reached this coupon's usage limit", 409);
  }

  const productIds = [...new Set(items.map((item) => item.productId))];

  const products = await Product.find({
    _id: { $in: productIds },
    status: "active",
  })
    .select("seller category variants")
    .lean();

  const productMap = new Map(
    products.map((product) => [product._id.toString(), product]),
  );

  let cartSubtotal = 0;
  let eligibleSubtotal = 0;

  for (const item of items) {
    const product = productMap.get(item.productId);

    if (!product) {
      throw new AppError("One or more products are unavailable", 400);
    }

    const variant = product.variants.find(
      (entry) =>
        entry._id.toString() === item.variantId &&
        entry.isActive &&
        entry.stock >= item.quantity,
    );

    if (!variant) {
      throw new AppError("One or more product variants are unavailable", 400);
    }

    const lineTotal = variant.price * item.quantity;

    if (!Number.isFinite(lineTotal)) {
      throw new AppError("Invalid cart value", 400);
    }

    cartSubtotal += lineTotal;

    const excluded = coupon.excludedProducts.some(
      (id) => id.toString() === item.productId,
    );

    const productIsIncluded =
      coupon.applicableProducts.length === 0 ||
      coupon.applicableProducts.some((id) => id.toString() === item.productId);

    const categoryIsIncluded =
      coupon.applicableCategories.length === 0 ||
      coupon.applicableCategories.some(
        (id) => id.toString() === product.category.toString(),
      );

    const sellerIsIncluded =
      coupon.ownerType === "platform" ||
      product.seller.toString() === coupon.seller.toString();

    if (
      !excluded &&
      productIsIncluded &&
      categoryIsIncluded &&
      sellerIsIncluded
    ) {
      eligibleSubtotal += lineTotal;
    }
  }

  if (cartSubtotal < coupon.minimumOrderValue) {
    throw new AppError(
      `Minimum order value of ${coupon.minimumOrderValue} is required`,
      400,
    );
  }

  if (eligibleSubtotal <= 0) {
    throw new AppError("Coupon is not applicable to these products", 400);
  }

  const discountAmount = calculateDiscount(coupon, eligibleSubtotal);

  return {
    coupon: {
      id: coupon._id,
      code: coupon.code,
      title: coupon.title,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
    },
    cartSubtotal: Math.round(cartSubtotal * 100) / 100,
    eligibleSubtotal: Math.round(eligibleSubtotal * 100) / 100,
    discountAmount,
    payableAmount: Math.round((cartSubtotal - discountAmount) * 100) / 100,
  };
};

export const getMyCouponRedemptions = async (
  userId,
  { page = 1, limit = 20 } = {},
) => {
  const skip = (page - 1) * limit;

  const [redemptions, total] = await Promise.all([
    CouponRedemption.find({
      user: userId,
      status: "redeemed",
    })
      .populate("coupon", "code title discountType discountValue")
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    CouponRedemption.countDocuments({
      user: userId,
      status: "redeemed",
    }),
  ]);

  return {
    redemptions,
    pagination: getPagination(page, limit, total),
  };
};
