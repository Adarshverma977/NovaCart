
import { z } from "zod";

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid product ID");

export const addWishlistProductSchema = z.object({
  body: z.object({
    productId: objectIdSchema,
  }),
});

export const removeWishlistProductSchema = z.object({
  body: z.object({
    productId: objectIdSchema,
  }),
});

export const clearWishlistSchema = z.object({});
