import { z } from "zod";

const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid ID");

const variantSchema = z.object({
  sku: z.string().trim().min(2).max(60),
  attributes: z.record(z.string(), z.string()).default({}),
  price: z.number().finite().min(0),
  compareAtPrice: z.number().finite().min(0).nullable().optional(),
  stock: z.number().int().min(0),
  isActive: z.boolean().optional(),
});

const productFields = {
  name: z.string().trim().min(3).max(150),
  description: z.string().trim().min(10).max(10000),
  brand: z.string().trim().max(100).nullable().optional(),
  category: objectIdSchema,
  subcategory: objectIdSchema.nullable().optional(),
  variants: z.array(variantSchema).min(1),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
};

export const createProductSchema = z.object({
  body: z.object(productFields),
});

export const updateProductSchema = z.object({
  params: z.object({
    productId: objectIdSchema,
  }),
  body: z
    .object({
      name: productFields.name.optional(),
      description: productFields.description.optional(),
      brand: productFields.brand,
      category: productFields.category.optional(),
      subcategory: productFields.subcategory,
      variants: productFields.variants.optional(),
      tags: productFields.tags,
    })
    .refine(
      (data) => Object.values(data).some((value) => value !== undefined),
      { message: "At least one product field is required" },
    ),
});

export const getProductSchema = z.object({
  params: z.object({
    productId: objectIdSchema,
  }),
});

export const deleteProductSchema = getProductSchema;

export const getSellerProductsSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    status: z
      .enum(["draft", "pending_review", "active", "rejected", "archived"])
      .optional(),
    search: z.string().trim().min(1).max(100).optional(),
  }),
});

export const getPublicProductsSchema = z.object({
  query: z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(20),
      category: objectIdSchema.optional(),
      subcategory: objectIdSchema.optional(),
      search: z.string().trim().min(1).max(100).optional(),
      minPrice: z.coerce.number().finite().min(0).optional(),
      maxPrice: z.coerce.number().finite().min(0).optional(),
      sort: z
        .enum(["newest", "oldest", "priceLowToHigh", "priceHighToLow"])
        .default("newest"),
    })
    .refine(
      (data) =>
        data.minPrice === undefined ||
        data.maxPrice === undefined ||
        data.minPrice <= data.maxPrice,
      {
        message: "Minimum price cannot exceed maximum price",
        path: ["minPrice"],
      },
    ),
});

export const submitProductForReviewSchema = getProductSchema;

export const reviewProductSchema = z.object({
  params: z.object({
    productId: objectIdSchema,
  }),
  body: z
    .object({
      status: z.enum(["active", "rejected"]),
      rejectionReason: z.string().trim().min(5).max(500).optional(),
    })
    .refine(
      (data) => data.status !== "rejected" || Boolean(data.rejectionReason),
      {
        message: "Rejection reason is required when rejecting a product",
        path: ["rejectionReason"],
      },
    ),
});

export const removeProductImageSchema = z.object({
  params: z.object({
    productId: objectIdSchema,
  }),
  body: z.object({
    fileId: z.string().trim().min(1, "Image file ID is required"),
  }),
});
