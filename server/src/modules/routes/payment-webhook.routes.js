import { Router } from "express";
import asyncHandler from "../../shared/utils/asyncHandler.js";
import { paymentWebhookController } from "../controllers/payment-webhook.controller.js";

const router = Router();

router.post("/", asyncHandler(paymentWebhookController));

export default router;
