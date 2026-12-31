import mongoose from "mongoose";

const couponRedemptionSchema = new mongoose.Schema(
  {
    coupon: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Coupon",
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      default: null,
    },
    couponCode: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },
    discountAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: ["reserved", "redeemed", "released"],
      default: "redeemed",
    },
    redeemedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

couponRedemptionSchema.index({ coupon: 1, user: 1, createdAt: -1 });
couponRedemptionSchema.index({ user: 1, createdAt: -1 });
couponRedemptionSchema.index({ order: 1 }, { sparse: true });

const CouponRedemption = mongoose.model(
  "CouponRedemption",
  couponRedemptionSchema,
);

export default CouponRedemption;
