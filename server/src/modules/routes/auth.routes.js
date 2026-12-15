import { Router } from "express";
import { register, login, logout } from "../controllers/auth.controller.js";

import validateMiddleware from "../../middlewares/validate.middleware.js";

import { registerSchema, loginSchema } from "../auth/auth.validation.js";

import asyncHandler from "../../shared/utils/asyncHandler.js";

const router = Router();

router.post(
  "/register",
  validateMiddleware(registerSchema),
  asyncHandler(register),
);

router.post("/login", validateMiddleware(loginSchema), asyncHandler(login));

router.post(
  "/logout",
  validateMiddleware(refreshTokenSchema),
  asyncHandler(logout),
);

export default router;
