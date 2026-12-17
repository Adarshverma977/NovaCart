import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import { env } from "../../config/env.js";

export const generateAccessToken = (userId, role) => {
  return jwt.sign({ userId, role }, env.ACCESS_TOKEN_SECRET, {
    expiresIn: env.ACCESS_TOKEN_EXPIRES_IN,
  });
};

export const generateRefreshToken = (userId) => {
  return jwt.sign({ userId }, env.REFRESH_TOKEN_SECRET, {
    expiresIn: env.REFRESH_TOKEN_EXPIRES_IN,
  });
};

export const verifyAccessToken = (token) => {
  return jwt.verify(token, env.ACCESS_TOKEN_SECRET);
};

export const verifyRefreshToken = (token) => {
  return jwt.verify(token, env.REFRESH_TOKEN_SECRET);
};

export const hashRefreshToken = (token) => {
  return crypto.createHash("sha256").update(token).digest("hex");
};

export const generateEmailVerificationToken = () => {
  return crypto.randomBytes(32).toString("hex");
};

export const hashEmailVerificationToken = (token) => {
  return crypto.createHash("sha256").update(token).digest("hex");
};

export const generatePasswordResetToken = () => {
  return crypto.randomBytes(32).toString("hex");
};

export const hashPasswordResetToken = (token) => {
  return crypto.createHash("sha256").update(token).digest("hex");
};