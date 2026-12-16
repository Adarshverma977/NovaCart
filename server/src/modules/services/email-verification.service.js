import EmailVerification from "../models/email-verification.model.js";
import AppError from "../../shared/errors/AppError.js";
import { env } from "../../config/env.js";
import User from "../models/user.model.js";

import {
  generateEmailVerificationToken,
  hashEmailVerificationToken,
} from "../../shared/utils/token.util.js";

import { addEmailJob } from "../../infrastructure/queues/email.producer.js";

export const sendVerificationEmail = async (user) => {
  if (user.isEmailVerified) {
    throw new AppError("Email is already verified", 400);
  }

  const token = generateEmailVerificationToken();
  const tokenHash = hashEmailVerificationToken(token);

  await EmailVerification.deleteMany({
    user: user._id,
    usedAt: null,
  });

  await EmailVerification.create({
    user: user._id,
    tokenHash,
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
  });

  const verificationUrl = `${env.CLIENT_URL}/verify-email?token=${token}`;

  await addEmailJob({
    to: user.email,
    subject: "Verify your NovaCart email",
    template: "email-verification",
    data: {
      name: user.name,
      verificationUrl,
    },
  });

  return true;
};

export const verifyUserEmail = async (token) => {
  if (!token) {
    throw new AppError("Verification token is required", 400);
  }

  const tokenHash = hashEmailVerificationToken(token);

  const verification = await EmailVerification.findOne({
    tokenHash,
    usedAt: null,
    expiresAt: { $gt: new Date() },
  });

  if (!verification) {
    throw new AppError("Invalid or expired verification link", 400);
  }

  const user = await User.findById(verification.user);

  if (!user) {
    throw new AppError("User account not found", 404);
  }

  if (user.isEmailVerified) {
    throw new AppError("Email is already verified", 400);
  }

  verification.usedAt = new Date();
  await verification.save();

  user.isEmailVerified = true;
  await user.save();

  return true;
};

export const resendVerificationEmail = async (email) => {
  const normalizedEmail = email.toLowerCase().trim();

  const user = await User.findOne({
    email: normalizedEmail,
  });

  if (!user || user.isEmailVerified || !user.isActive) {
    return true;
  }

  await sendVerificationEmail(user);

  return true;
};
