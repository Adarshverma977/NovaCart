import {
  registerUser,
  loginUser,
  refreshUserToken,
  logoutUser,
} from "../services/auth.service.js";

import { sendSuccess } from "../../shared/utils/response.util.js";

import { verifyUserEmail } from "../services/email-verification.service.js";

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