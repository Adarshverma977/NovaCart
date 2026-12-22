import {
  registerUser,
  loginUser,
  refreshUserToken,
  logoutUser,
  changeUserPassword,
  deactivateUserAccount,
  updateUserProfile,
  getUserProfile,
  uploadUserProfilePhoto,
  removeUserProfilePhoto,
} from "../services/auth.service.js";

import { sendSuccess } from "../../shared/utils/response.util.js";

import {
  verifyUserEmail,
  resendVerificationEmail,
} from "../services/email-verification.service.js";

import {
  getUserSessions,
  revokeUserSession,
} from "../services/session.service.js";

import {
  forgotPassword,
  resetPassword,
} from "../services/password-reset.service.js";

export const register = async (req, res) => {
  const user = await registerUser(req.validated.body);

  return sendSuccess(res, {
    statusCode: 201,
    message: "Account registered successfully",
    data: { user },
  });
};

export const login = async (req, res) => {
  const result = await loginUser(req.validated.body);

  return sendSuccess(res, {
    statusCode: 200,
    message: "Login successful",
    data: result,
  });
};

export const logout = async (req, res) => {
  await logoutUser(req.validated.body.refreshToken);

  return sendSuccess(res, {
    statusCode: 200,
    message: "Logout successful",
    data: null,
  });
};

export const verifyEmail = async (req, res) => {
  await verifyUserEmail(req.validated.query.token);

  return sendSuccess(res, {
    statusCode: 200,
    message: "Email verified successfully",
    data: null,
  });
};

export const resendVerification = async (req, res) => {
  await resendVerificationEmail(req.validated.body.email, req.ip);

  return sendSuccess(res, {
    statusCode: 200,
    message: "If the account is eligible, a verification email will be sent",
    data: null,
  });
};

export const getSessions = async (req, res) => {
  const sessions = await getUserSessions(req.user._id);

  return sendSuccess(res, {
    statusCode: 200,
    message: "Sessions retrieved successfully",
    data: { sessions },
  });
};

export const revokeSession = async (req, res) => {
  await revokeUserSession(req.user._id, req.validated.params.sessionId);

  return sendSuccess(res, {
    statusCode: 200,
    message: "Session revoked successfully",
    data: null,
  });
};

export const refresh = async (req, res) => {
  const result = await refreshUserToken(req.validated.body.refreshToken);

  return sendSuccess(res, {
    statusCode: 200,
    message: "Access token refreshed successfully",
    data: result,
  });
};

export const forgotPasswordController = async (req, res) => {
  await forgotPassword(req.validated.body.email, req.ip);

  return sendSuccess(res, {
    statusCode: 200,
    message:
      "If the account is eligible, password reset instructions will be sent",
    data: null,
  });
};

export const resetPasswordController = async (req, res) => {
  const { token, newPassword } = req.validated.body;

  await resetPassword(token, newPassword);

  return sendSuccess(res, {
    statusCode: 200,
    message: "Password reset successfully. Please login again.",
    data: null,
  });
};

export const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.validated.body;

  await changeUserPassword(req.user._id, currentPassword, newPassword);

  return sendSuccess(res, {
    statusCode: 200,
    message: "Password changed successfully. Please login again.",
    data: null,
  });
};

export const deactivateAccount = async (req, res) => {
  const { password } = req.validated.body;

  await deactivateUserAccount(req.user._id, password);

  return sendSuccess(res, {
    statusCode: 200,
    message: "Account deactivated successfully",
    data: null,
  });
};

export const updateProfile = async (req, res) => {
  const user = await updateUserProfile(req.user._id, req.validated.body);

  return sendSuccess(res, {
    statusCode: 200,
    message: "Profile updated successfully",
    data: { user },
  });
};

export const getProfile = async (req, res) => {
  const user = await getUserProfile(req.user._id);

  return sendSuccess(res, {
    statusCode: 200,
    message: "Profile retrieved successfully",
    data: { user },
  });
};

export const uploadProfilePhoto = async (req, res) => {
  const user = await uploadUserProfilePhoto(req.user._id, req.file);

  return sendSuccess(res, {
    statusCode: 200,
    message: "Profile photo uploaded successfully",
    data: { user },
  });
};

export const removeProfilePhoto = async (req, res) => {
  const user = await removeUserProfilePhoto(req.user._id);

  return sendSuccess(res, {
    statusCode: 200,
    message: "Profile photo removed successfully",
    data: { user },
  });
};
