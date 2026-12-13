import { Router } from "express";
import { register } from "../controllers/auth.controller.js";
import validateMiddleware from "../../middlewares/validate.middleware.js";
import { registerSchema } from "../auth/auth.validation.js";
import asyncHandler from "../../../shared/utils/asyncHandler.js";

const router = Router();

router.post(
  "/register",
  validateMiddleware(registerSchema),
  asyncHandler(register),
);

export default router;
