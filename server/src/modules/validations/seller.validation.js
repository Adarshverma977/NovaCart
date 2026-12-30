import { z } from "zod";

const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid ID");

const slugSchema = z
  .string()
  .trim()
  .min(3)
  .max(100)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid store slug");

const storeFields = z.object({
  storeName: z.string().trim().min(3).max(100),
  description: z.string().trim().min(10).max(2000),
  businessEmail: z.string().trim().email().max(254),
  businessPhone: z
    .string()
    .trim()
    .regex(/^\+?[0-9]{7,15}$/),
  businessAddress: objectIdSchema.nullable().optional(),
});

export const createSellerSchema = z.object({
  body: storeFields.extend({
    slug: slugSchema.optional(),
  }),
});

export const updateSellerSchema = z.object({
  body: storeFields
    .partial()
    .extend({
      slug: slugSchema.optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field is required",
    }),
});

export const getPublicSellerSchema = z.object({
  params: z.object({
    slug: slugSchema,
  }),
});

export const reviewSellerSchema = z.object({
  params: z.object({
    sellerId: objectIdSchema,
  }),
  body: z
    .object({
      status: z.enum(["approved", "rejected"]),
      rejectionReason: z.string().trim().min(5).max(500).optional(),
    })
    .superRefine((data, context) => {
      if (data.status === "rejected" && !data.rejectionReason) {
        context.addIssue({
          code: "custom",
          path: ["rejectionReason"],
          message: "Rejection reason is required",
        });
      }
    }),
});

export const suspendSellerSchema = z.object({
  params: z.object({
    sellerId: objectIdSchema,
  }),
  body: z.object({
    reason: z.string().trim().min(5).max(500),
  }),
});

export const getSellerSchema = z.object({
  params: z.object({
    sellerId: objectIdSchema,
  }),
});

export const getSellerApplicationsSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    status: z
      .enum(["pending", "approved", "rejected", "suspended", "all"])
      .default("pending"),
  }),
});
