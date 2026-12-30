import { z } from "zod";

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid address ID");

const phoneSchema = z
  .string()
  .trim()
  .regex(/^\+?[0-9]{7,15}$/, "Invalid phone number");

const addressFields = z.object({
  fullName: z.string().trim().min(2).max(100),
  phone: phoneSchema,
  alternatePhone: phoneSchema.nullable().optional(),
  addressLine1: z.string().trim().min(5).max(200),
  addressLine2: z.string().trim().max(200).nullable().optional(),
  landmark: z.string().trim().max(150).nullable().optional(),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  postalCode: z.string().trim().min(3).max(12),
  country: z.string().trim().min(2).max(100).default("India"),
  addressType: z.enum(["home", "work", "other"]).default("home"),
  isDefault: z.boolean().default(false),
});

export const createAddressSchema = z.object({
  body: addressFields,
});

export const updateAddressSchema = z.object({
  params: z.object({
    addressId: objectIdSchema,
  }),
  body: addressFields
    .partial()
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field is required",
    }),
});

export const getAddressSchema = z.object({
  params: z.object({
    addressId: objectIdSchema,
  }),
});

export const deleteAddressSchema = getAddressSchema;

export const setDefaultAddressSchema = getAddressSchema;
