import { z } from "zod";

const skuSchema = z
  .string()
  .trim()
  .min(2)
  .max(60)
  .transform((value) => value.toUpperCase());

const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, {
  message: "Invalid ID",
});

const paginationSchema = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
};

export const adjustStockSchema = z.object({
  params: z.object({
    sku: skuSchema,
  }),
  body: z
    .object({
      type: z.enum(["increase", "decrease", "set"]),
      quantity: z.number().int().safe().min(0),
      reason: z.string().trim().min(3).max(300),
    })
    .superRefine((data, ctx) => {
      if (data.type !== "set" && data.quantity < 1) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["quantity"],
          message: "Quantity must be greater than zero",
        });
      }
    }),
});

export const updateStockThresholdSchema = z.object({
  params: z.object({
    sku: skuSchema,
  }),
  body: z.object({
    lowStockThreshold: z.number().int().safe().min(0),
  }),
});

export const getInventorySchema = z.object({
  query: z.object({
    ...paginationSchema,
    search: z.string().trim().max(100).optional(),
    stockStatus: z.enum(["all", "low", "out"]).default("all"),
  }),
});

export const getStockMovementsSchema = z.object({
  params: z.object({
    sku: skuSchema,
  }),
  query: z.object({
    ...paginationSchema,
    type: z.enum(["increase", "decrease", "set"]).optional(),
  }),
});

export const getAdminInventorySchema = z.object({
  query: z.object({
    ...paginationSchema,
    search: z.string().trim().max(100).optional(),
    stockStatus: z.enum(["all", "low", "out"]).default("all"),
    seller: objectIdSchema.optional(),
  }),
});
