import { z } from "zod";

const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, {
  message: "Invalid ID",
});

const razorpayIdSchema = z.string().trim().min(1).max(100);

const razorpaySignatureSchema = z
  .string()
  .trim()
  .regex(/^[a-fA-F0-9]{64}$/, {
    message: "Invalid Razorpay signature format",
  });

export const createPaymentSchema = z.object({
  body: z
    .object({
      orderId: objectIdSchema,
    })
    .strict(),
});

export const verifyPaymentSchema = z.object({
  body: z
    .object({
      orderId: objectIdSchema,
      razorpay_order_id: razorpayIdSchema,
      razorpay_payment_id: razorpayIdSchema,
      razorpay_signature: razorpaySignatureSchema,
    })
    .strict(),
});

export const getPaymentSchema = z.object({
  params: z.object({
    paymentId: objectIdSchema,
  }),
});

export const getOrderPaymentSchema = z.object({
  params: z.object({
    orderId: objectIdSchema,
  }),
});
