import { z } from "zod";

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid category ID");

const categoryFields = {
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(500).nullable().optional(),
  parent: objectIdSchema.nullable().optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().min(0).optional(),
  seo: z
    .object({
      title: z.string().trim().max(70).nullable().optional(),
      description: z.string().trim().max(160).nullable().optional(),
    })
    .optional(),
};

export const createCategorySchema = z.object({
  body: z.object({
    name: categoryFields.name,
    description: categoryFields.description,
    parent: categoryFields.parent,
    sortOrder: categoryFields.sortOrder,
    seo: categoryFields.seo,
  }),
});

export const updateCategorySchema = z.object({
  params: z.object({
    categoryId: objectIdSchema,
  }),
  body: z
    .object({
      name: categoryFields.name.optional(),
      description: categoryFields.description,
      parent: categoryFields.parent,
      isActive: categoryFields.isActive,
      sortOrder: categoryFields.sortOrder,
      seo: categoryFields.seo,
    })
    .refine(
      (data) => Object.values(data).some((value) => value !== undefined),
      { message: "At least one category field is required" },
    ),
});

export const getCategorySchema = z.object({
  params: z.object({
    categoryId: objectIdSchema,
  }),
});

export const deleteCategorySchema = getCategorySchema;

export const getCategoriesSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    parent: z.union([z.literal("root"), objectIdSchema]).optional(),
  }),
});
