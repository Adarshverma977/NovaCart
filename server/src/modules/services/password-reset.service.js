import mongoose from "mongoose";
import User from "../models/user.model.js";
import PasswordReset from "../models/password-reset.model.js";
import { env } from "../../config/env.js";
import { addEmailJob } from "../../infrastructure/queues/email.producer.js";
import Session from "../models/session.model.js";
import AppError from "../../shared/errors/AppError.js";
import { hashPassword } from "../../shared/utils/password.util.js";

import {
  generatePasswordResetToken,
  hashPasswordResetToken,
} from "../../shared/utils/token.util.js";

export const forgotPassword = async (email) => {
  const normalizedEmail = email.toLowerCase().trim();

  const user = await User.findOne({
    email: normalizedEmail,
    isActive: true,
    isEmailVerified: true,
  });

  if (!user) {
    return true;
  }

  const token = generatePasswordResetToken();
  const tokenHash = hashPasswordResetToken(token);

  await PasswordReset.deleteMany({
    user: user._id,
    usedAt: null,
  });

  await PasswordReset.create({
    user: user._id,
    tokenHash,
    expiresAt: new Date(Date.now() + 15 * 60 * 1000),
  });

  const resetUrl = `${env.CLIENT_URL}/reset-password?token=${token}`;

  await addEmailJob({
    to: user.email,
    subject: "Reset your NovaCart password",
    template: "password-reset",
    data: {
      name: user.name,
      resetUrl,
    },
  });

  return true;
};

export const resetPassword = async (token, newPassword) => {
  if (!token) {
    throw new AppError("Reset token is required", 400);
  }

  const tokenHash = hashPasswordResetToken(token);

  const resetRecord = await PasswordReset.findOne({
    tokenHash,
    usedAt: null,
    expiresAt: { $gt: new Date() },
  });

  if (!resetRecord) {
    throw new AppError("Invalid or expired password reset link", 400);
  }

  const user = await User.findById(resetRecord.user);

  if (!user || !user.isActive) {
    throw new AppError("User account is unavailable", 400);
  }

  const hashedPassword = await hashPassword(newPassword);

  const mongoSession = await mongoose.startSession();

  try {
    await mongoSession.withTransaction(async () => {
      const updatedResetRecord = await PasswordReset.findOneAndUpdate(
        {
          _id: resetRecord._id,
          usedAt: null,
          expiresAt: { $gt: new Date() },
        },
        {
          $set: {
            usedAt: new Date(),
          },
        },
        {
          new: true,
          session: mongoSession,
        },
      );

      if (!updatedResetRecord) {
        throw new AppError("Password reset link has already been used", 400);
      }

      const updatedUser = await User.updateOne(
        {
          _id: user._id,
          isActive: true,
        },
        {
          $set: {
            password: hashedPassword,
          },
        },
        { session: mongoSession },
      );

      if (updatedUser.matchedCount !== 1) {
        throw new AppError("User account is unavailable", 400);
      }

      await PasswordReset.updateMany(
        {
          user: user._id,
          _id: { $ne: resetRecord._id },
          usedAt: null,
        },
        {
          $set: {
            usedAt: new Date(),
          },
        },
        { session: mongoSession },
      );

      await Session.updateMany(
        {
          user: user._id,
          revokedAt: null,
        },
        {
          $set: {
            revokedAt: new Date(),
          },
        },
        { session: mongoSession },
      );
    });
  } finally {
    await mongoSession.endSession();
  }

  return true;
};
