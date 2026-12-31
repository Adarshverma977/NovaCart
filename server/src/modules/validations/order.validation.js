import { z } from "zod";

const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid ID");

const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const createOrderSchema = z.object({
  body: z
    .object({
      shippingAddressId: objectIdSchema,
      billingAddressId: objectIdSchema.optional(),
      billingAddressSameAsShipping: z.boolean().default(true),
      couponCode: z.string().trim().min(3).max(40).optional(),
      paymentMethod: z.enum(["cod", "online"]),
    })
    .superRefine((data, context) => {
      if (!data.billingAddressSameAsShipping && !data.billingAddressId) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["billingAddressId"],
          message: "Billing address is required",
        });
      }
    }),
});

export const getMyOrdersSchema = z.object({
  query: paginationSchema.extend({
    status: z
      .enum([
        "confirmed",
        "processing",
        "partially_shipped",
        "shipped",
        "partially_delivered",
        "delivered",
        "cancelled",
        "partially_cancelled",
      ])
      .optional(),
  }),
});

export const getOrderByIdSchema = z.object({
  params: z.object({
    orderId: objectIdSchema,
  }),
});

export const cancelOrderSchema = z.object({
  params: z.object({
    orderId: objectIdSchema,
  }),
  body: z.object({
    reason: z.string().trim().min(3).max(300),
  }),
});

export const getSellerOrdersSchema = z.object({
  query: paginationSchema.extend({
    status: z
      .enum(["confirmed", "processing", "shipped", "delivered", "cancelled"])
      .optional(),
  }),
});

export const updateSellerOrderItemStatusSchema = z.object({
  params: z.object({
    orderId: objectIdSchema,
    itemId: objectIdSchema,
  }),
  body: z.object({
    status: z.enum(["processing", "shipped", "delivered"]),
  }),
});

export const getAdminOrdersSchema = z.object({
  query: paginationSchema.extend({
    status: z
      .enum([
        "confirmed",
        "processing",
        "partially_shipped",
        "shipped",
        "partially_delivered",
        "delivered",
        "cancelled",
        "partially_cancelled",
      ])
      .optional(),
    paymentStatus: z
      .enum(["pending", "paid", "failed", "refunded", "partially_refunded"])
      .optional(),
    search: z.string().trim().max(100).optional(),
  }),
});
