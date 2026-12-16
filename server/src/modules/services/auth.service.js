import User from "../models/user.model.js";
import Session from "../models/session.model.js";
import AppError from "../../shared/errors/AppError.js";
import { sendVerificationEmail } from "./email-verification.service.js";

import {
  hashPassword,
  comparePassword,
} from "../../shared/utils/password.util.js";

import {
  generateAccessToken,
  generateRefreshToken,
  hashRefreshToken,
  verifyRefreshToken,
} from "../../shared/utils/token.util.js";

export const registerUser = async (userData) => {
  const { name, email, password } = userData;

  const normalizedEmail = email.toLowerCase().trim();

  const existingUser = await User.findOne({
    email: normalizedEmail,
  });

  if (existingUser) {
    throw new AppError("Email is already registered", 409);
  }

  const hashedPassword = await hashPassword(password);

  const user = await User.create({
    name,
    email: normalizedEmail,
    password: hashedPassword,
  });

  await sendVerificationEmail(user);

  const userObject = user.toObject();
  delete userObject.password;

  return userObject;
};

export const loginUser = async (loginData) => {
  const { email, password } = loginData;

  const normalizedEmail = email.toLowerCase().trim();

  const user = await User.findOne({
    email: normalizedEmail,
  }).select("+password");

  if (!user || !(await comparePassword(password, user.password))) {
    throw new AppError("Invalid email or password", 401);
  }

  if (!user.isActive) {
    throw new AppError("Your account is inactive", 403);
  }

  if (!user.isEmailVerified) {
    throw new AppError("Please verify your email before logging in", 403);
  }

  const accessToken = generateAccessToken(user._id, user.role);
  const refreshToken = generateRefreshToken(user._id);

  const refreshTokenHash = hashRefreshToken(refreshToken);

  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  await Session.create({
    user: user._id,
    refreshTokenHash,
    expiresAt,
  });

  const userObject = user.toObject();
  delete userObject.password;

  return {
    user: userObject,
    accessToken,
    refreshToken,
  };
};

export const refreshUserToken = async (token) => {
  let decoded;

  try {
    decoded = verifyRefreshToken(token);
  } catch {
    throw new AppError("Invalid or expired refresh token", 401);
  }

  const refreshTokenHash = hashRefreshToken(token);

  const session = await Session.findOne({
    user: decoded.userId,
    refreshTokenHash,
    revokedAt: null,
    expiresAt: { $gt: new Date() },
  });

  if (!session) {
    throw new AppError("Session is invalid or expired", 401);
  }

  const user = await User.findById(decoded.userId);

  if (!user || !user.isActive) {
    throw new AppError("User account is unavailable", 401);
  }

  if (!user.isEmailVerified) {
    throw new AppError("Please verify your email first", 403);
  }

  const newAccessToken = generateAccessToken(user._id, user.role);
  const newRefreshToken = generateRefreshToken(user._id);

  session.refreshTokenHash = hashRefreshToken(newRefreshToken);
  session.expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  await session.save();

  return {
    accessToken: newAccessToken,
    refreshToken: newRefreshToken,
  };
};

export const logoutUser = async (token) => {
  const refreshTokenHash = hashRefreshToken(token);

  const session = await Session.findOne({
    refreshTokenHash,
    revokedAt: null,
  });

  if (!session) {
    throw new AppError("Session not found or already logged out", 404);
  }

  session.revokedAt = new Date();

  await session.save();

  return true;
};
