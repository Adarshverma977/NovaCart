import mongoose from "mongoose";

const couponSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
      minlength: 3,
      maxlength: 40,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 120,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: null,
    },
    ownerType: {
      type: String,
      enum: ["platform", "seller"],
      required: true,
    },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    discountType: {
      type: String,
      enum: ["percentage", "fixed"],
      required: true,
    },
    discountValue: {
      type: Number,
      required: true,
      min: 0.01,
    },
    maximumDiscount: {
      type: Number,
      default: null,
      min: 0,
    },
    minimumOrderValue: {
      type: Number,
      default: 0,
      min: 0,
    },
    applicableProducts: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
      },
    ],
    applicableCategories: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Category",
      },
    ],
    excludedProducts: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
      },
    ],
    startsAt: {
      type: Date,
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    usageLimit: {
      type: Number,
      default: null,
      min: 1,
      validate: {
        validator: (value) => value === null || Number.isSafeInteger(value),
        message: "Usage limit must be a safe integer",
      },
    },
    perUserLimit: {
      type: Number,
      default: 1,
      min: 1,
      validate: Number.isSafeInteger,
    },
    usageCount: {
      type: Number,
      default: 0,
      min: 0,
      validate: Number.isSafeInteger,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

couponSchema.pre("validate", function (next) {
  if (this.ownerType === "platform" && this.seller) {
    this.invalidate("seller", "Platform coupons cannot belong to a seller");
  }

  if (this.ownerType === "seller" && !this.seller) {
    this.invalidate("seller", "Seller coupons require a seller");
  }

  if (this.discountType === "percentage" && this.discountValue > 100) {
    this.invalidate("discountValue", "Percentage discount cannot exceed 100");
  }

  if (
    this.discountType === "fixed" &&
    this.maximumDiscount !== null &&
    this.maximumDiscount !== undefined
  ) {
    this.invalidate(
      "maximumDiscount",
      "Maximum discount is only applicable to percentage coupons",
    );
  }

  if (this.expiresAt <= this.startsAt) {
    this.invalidate("expiresAt", "Expiry date must be after start date");
  }

  next();
});

couponSchema.index({ code: 1 }, { unique: true });
couponSchema.index({ ownerType: 1, seller: 1, isActive: 1 });
couponSchema.index({ startsAt: 1, expiresAt: 1, isActive: 1 });

const Coupon = mongoose.model("Coupon", couponSchema);

export default Coupon;
