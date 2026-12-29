import { z } from "zod";

const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid ID");

const cartItemSchema = z.object({
  productId: objectIdSchema,
  variantId: objectIdSchema,
});

export const addCartItemSchema = z.object({
  body: cartItemSchema.extend({
    quantity: z.number().int().min(1).max(100),
  }),
});

export const updateCartItemSchema = z.object({
  body: cartItemSchema.extend({
    quantity: z.number().int().min(1).max(100),
  }),
});

export const removeCartItemSchema = z.object({
  body: cartItemSchema,
});

export const clearCartSchema = z.object({});
