import { z } from "zod";

const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, {
  message: "Invalid ID",
});

const couponCodeSchema = z
  .string()
  .trim()
  .min(3)
  .max(40)
  .regex(/^[A-Za-z0-9_-]+$/)
  .transform((value) => value.toUpperCase());

const couponFields = {
  code: couponCodeSchema,
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().max(500).nullable().optional(),
  discountType: z.enum(["percentage", "fixed"]),
  discountValue: z.number().positive().finite(),
  maximumDiscount: z.number().positive().finite().nullable().optional(),
  minimumOrderValue: z.number().nonnegative().finite().default(0),
  applicableProducts: z.array(objectIdSchema).default([]),
  applicableCategories: z.array(objectIdSchema).default([]),
  excludedProducts: z.array(objectIdSchema).default([]),
  startsAt: z.coerce.date(),
  expiresAt: z.coerce.date(),
  usageLimit: z.number().int().safe().positive().nullable().default(null),
  perUserLimit: z.number().int().safe().positive().default(1),
  isActive: z.boolean().default(true),
};

const validateCouponRules = (data, ctx) => {
  if (data.expiresAt <= data.startsAt) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["expiresAt"],
      message: "Expiry date must be after start date",
    });
  }

  if (data.discountType === "percentage" && data.discountValue > 100) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["discountValue"],
      message: "Percentage discount cannot exceed 100",
    });
  }

  if (
    data.discountType === "fixed" &&
    data.maximumDiscount !== null &&
    data.maximumDiscount !== undefined
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["maximumDiscount"],
      message: "Maximum discount is only applicable to percentage coupons",
    });
  }

  const productIds = [
    ...(data.applicableProducts ?? []),
    ...(data.excludedProducts ?? []),
  ];

  if (new Set(productIds).size !== productIds.length) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["applicableProducts"],
      message: "Duplicate or conflicting product IDs are not allowed",
    });
  }

  if (
    new Set(data.applicableCategories ?? []).size !==
    (data.applicableCategories ?? []).length
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["applicableCategories"],
      message: "Duplicate category IDs are not allowed",
    });
  }
};

export const createCouponSchema = z.object({
  body: z.object(couponFields).superRefine(validateCouponRules),
});

export const updateCouponSchema = z.object({
  params: z.object({
    couponId: objectIdSchema,
  }),
  body: z
    .object({
      title: couponFields.title.optional(),
      description: couponFields.description,
      discountType: couponFields.discountType.optional(),
      discountValue: couponFields.discountValue.optional(),
      maximumDiscount: couponFields.maximumDiscount,
      minimumOrderValue: couponFields.minimumOrderValue.optional(),
      applicableProducts: couponFields.applicableProducts.optional(),
      applicableCategories: couponFields.applicableCategories.optional(),
      excludedProducts: couponFields.excludedProducts.optional(),
      startsAt: couponFields.startsAt.optional(),
      expiresAt: couponFields.expiresAt.optional(),
      usageLimit: couponFields.usageLimit.optional(),
      perUserLimit: couponFields.perUserLimit.optional(),
      isActive: couponFields.isActive.optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field is required",
    })
    .superRefine(validateCouponRules),
});

export const getCouponSchema = z.object({
  params: z.object({
    couponId: objectIdSchema,
  }),
});

export const getCouponsSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    search: z.string().trim().max(100).optional(),
    isActive: z.enum(["true", "false", "all"]).default("all"),
  }),
});

export const validateCouponSchema = z.object({
  body: z.object({
    code: couponCodeSchema,
    items: z
      .array(
        z.object({
          productId: objectIdSchema,
          variantId: objectIdSchema,
          quantity: z.number().int().safe().min(1).max(100),
        }),
      )
      .min(1)
      .max(100),
  }),
});

export const getMyCouponRedemptionsSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  }),
});
