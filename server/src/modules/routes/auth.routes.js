import { Router } from "express";
import { register, login, logout, verifyEmail } from "../controllers/auth.controller.js";

import validateMiddleware from "../../middlewares/validate.middleware.js";

import { registerSchema, loginSchema, refreshTokenSchema, verifyEmailSchema } from "../auth/auth.validation.js";

import asyncHandler from "../../shared/utils/asyncHandler.js";

const router = Router();

router.post(
  "/register",
  validateMiddleware(registerSchema),
  asyncHandler(register),
);

router.get(
  "/verify-email",
  validateMiddleware(verifyEmailSchema),
  asyncHandler(verifyEmail),
);

router.post("/login", validateMiddleware(loginSchema), asyncHandler(login));

router.post(
  "/logout",
  validateMiddleware(refreshTokenSchema),
  asyncHandler(logout),
);

export default router;
