import mongoose from "mongoose";
import crypto from "node:crypto";
import { consumeRateLimit } from "../../infrastructure/cache/redis.service.js";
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
  const mongoSession = await mongoose.startSession();

  try {
    let verified = false;

    await mongoSession.withTransaction(async () => {
      const verification = await EmailVerification.findOne({
        tokenHash,
        usedAt: null,
        expiresAt: { $gt: new Date() },
      }).session(mongoSession);

      if (!verification) {
        throw new AppError("Invalid or expired verification link", 400);
      }

      const user = await User.findById(verification.user).session(mongoSession);

      if (!user) {
        throw new AppError("User account not found", 404);
      }

      if (user.isEmailVerified) {
        throw new AppError("Email is already verified", 400);
      }

      verification.usedAt = new Date();
      await verification.save({ session: mongoSession });

      user.isEmailVerified = true;
      await user.save({ session: mongoSession });

      verified = true;
    });

    return verified;
  } finally {
    await mongoSession.endSession();
  }
};


export const resendVerificationEmail = async (email, ipAddress) => {
  const normalizedEmail = email.toLowerCase().trim();

  const emailHash = crypto
    .createHash("sha256")
    .update(normalizedEmail)
    .digest("hex");

    const ipHash = crypto.createHash("sha256").update(ipAddress).digest("hex");

    const ipRateLimit = await consumeRateLimit({
      key: `email-verification-ip:${ipHash}`,
      limit: 20,
      windowSeconds: 3600,
      cooldownSeconds: 3,
    });

    if (!ipRateLimit.allowed) {
      return true;
    }

  const rateLimit = await consumeRateLimit({
    key: `email-verification:${emailHash}`,
    limit: 5,
    windowSeconds: 3600,
    cooldownSeconds: 60,
  });

  if (!rateLimit.allowed) {
    return true;
  }

  const user = await User.findOne({
    email: normalizedEmail,
  });

  if (!user || user.isEmailVerified || !user.isActive) {
    return true;
  }

  await sendVerificationEmail(user);

  return true;
};
