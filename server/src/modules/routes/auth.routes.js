import { Router } from "express";

import {
  register,
  login,
  logout,
  verifyEmail,
  resendVerification,
  refresh,
  getSessions,
  revokeSession,
  forgotPasswordController,
  resetPasswordController,
  changePassword,
  deactivateAccount,
  updateProfile,
  getProfile,
  uploadProfilePhoto,
  removeProfilePhoto,
} from "../controllers/auth.controller.js";

import validateMiddleware from "../../middlewares/validate.middleware.js";
import protect from "../../middlewares/auth.middleware.js";
import { uploadProfilePhoto as uploadProfilePhotoMiddleware } from "../../middlewares/upload.middleware.js";

import {
  registerSchema,
  loginSchema,
  refreshTokenSchema,
  verifyEmailSchema,
  resendVerificationSchema,
  revokeSessionSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
  deactivateAccountSchema,
  updateProfileSchema,
} from "../auth/auth.validation.js";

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

router.post(
  "/resend-verification",
  validateMiddleware(resendVerificationSchema),
  asyncHandler(resendVerification),
);

router.post("/login", validateMiddleware(loginSchema), asyncHandler(login));

router.post(
  "/refresh",
  validateMiddleware(refreshTokenSchema),
  asyncHandler(refresh),
);

router.post(
  "/forgot-password",
  validateMiddleware(forgotPasswordSchema),
  asyncHandler(forgotPasswordController),
);

router.post(
  "/reset-password",
  validateMiddleware(resetPasswordSchema),
  asyncHandler(resetPasswordController),
);

router.patch(
  "/change-password",
  protect,
  validateMiddleware(changePasswordSchema),
  asyncHandler(changePassword),
);

router.delete(
  "/account",
  protect,
  validateMiddleware(deactivateAccountSchema),
  asyncHandler(deactivateAccount),
);

router.post(
  "/logout",
  validateMiddleware(refreshTokenSchema),
  asyncHandler(logout),
);

router.patch(
  "/profile",
  protect,
  validateMiddleware(updateProfileSchema),
  asyncHandler(updateProfile),
);

router.post(
  "/profile/photo",
  protect,
  uploadProfilePhotoMiddleware,
  asyncHandler(uploadProfilePhoto),
);

router.delete("/profile/photo", protect, asyncHandler(removeProfilePhoto));

router.get("/profile", protect, asyncHandler(getProfile));

router.get("/sessions", protect, asyncHandler(getSessions));

router.delete(
  "/sessions/:sessionId",
  protect,
  validateMiddleware(revokeSessionSchema),
  asyncHandler(revokeSession),
);

export default router;
