import crypto from "node:crypto";
import mongoose from "mongoose";
import User from "../models/user.model.js";
import Session from "../models/session.model.js";
import AppError from "../../shared/errors/AppError.js";
import { sendVerificationEmail } from "./email-verification.service.js";
import {
  uploadImage,
  deleteImage,
} from "../../infrastructure/storage/imagekit.service.js";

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
  const familyId = crypto.randomUUID();

  await Session.create({
    user: user._id,
    familyId,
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
  const mongoSession = await mongoose.startSession();

  let result = null;
  let reuseDetected = false;

  try {
    await mongoSession.withTransaction(async () => {
      const currentSession = await Session.findOne({
        user: decoded.userId,
        refreshTokenHash,
      }).session(mongoSession);

      if (!currentSession) {
        throw new AppError("Session not found or expired", 401);
      }

      if (currentSession.revokedAt) {
        if (currentSession.replacedByTokenHash) {
          await Session.updateMany(
            {
              user: decoded.userId,
              familyId: currentSession.familyId,
              revokedAt: null,
            },
            {
              $set: {
                revokedAt: new Date(),
              },
            },
            {
              session: mongoSession,
            },
          );

          reuseDetected = true;
          return;
        }

        throw new AppError("Session has been revoked", 401);
      }

      if (currentSession.expiresAt <= new Date()) {
        throw new AppError("Session has expired", 401);
      }

      const user = await User.findById(decoded.userId).session(mongoSession);

      if (!user || !user.isActive || !user.isEmailVerified) {
        throw new AppError("User account is unavailable", 401);
      }

      const newAccessToken = generateAccessToken(user._id, user.role);
      const newRefreshToken = generateRefreshToken(user._id);
      const newRefreshTokenHash = hashRefreshToken(newRefreshToken);
      const newExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

      const revokedSession = await Session.findOneAndUpdate(
        {
          _id: currentSession._id,
          refreshTokenHash,
          revokedAt: null,
          expiresAt: { $gt: new Date() },
        },
        {
          $set: {
            revokedAt: new Date(),
            replacedByTokenHash: newRefreshTokenHash,
          },
        },
        {
          new: true,
          runValidators: true,
          session: mongoSession,
        },
      );

      if (!revokedSession) {
        throw new AppError("Refresh token has already been used", 401);
      }

      await Session.create(
        [
          {
            user: user._id,
            familyId: currentSession.familyId,
            refreshTokenHash: newRefreshTokenHash,
            expiresAt: newExpiresAt,
          },
        ],
        {
          session: mongoSession,
        },
      );

      result = {
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
      };
    });

    if (reuseDetected) {
      throw new AppError(
        "Refresh token reuse detected. Session family has been revoked.",
        401,
      );
    }

    if (!result) {
      throw new AppError("Unable to refresh session", 401);
    }

    return result;
  } finally {
    await mongoSession.endSession();
  }
};

export const logoutUser = async (token) => {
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
  });

  if (!session || session.revokedAt) {
    throw new AppError("Session not found or already logged out", 404);
  }

  await Session.updateMany(
    {
      user: decoded.userId,
      familyId: session.familyId,
      revokedAt: null,
    },
    {
      $set: {
        revokedAt: new Date(),
      },
    },
  );

  return true;
};

export const changeUserPassword = async (
  userId,
  currentPassword,
  newPassword,
) => {
  const user = await User.findById(userId).select("+password");

  if (!user || !user.isActive) {
    throw new AppError("User account is unavailable", 404);
  }

  const isPasswordValid = await comparePassword(currentPassword, user.password);

  if (!isPasswordValid) {
    throw new AppError("Current password is incorrect", 401);
  }

  const hashedPassword = await hashPassword(newPassword);
  const mongoSession = await mongoose.startSession();

  try {
    await mongoSession.withTransaction(async () => {
      const updatedUser = await User.updateOne(
        {
          _id: userId,
          isActive: true,
          password: user.password,
        },
        {
          $set: {
            password: hashedPassword,
          },
        },
        { session: mongoSession },
      );

      if (updatedUser.matchedCount !== 1) {
        throw new AppError(
          "Password was changed or account is unavailable. Please try again.",
          409,
        );
      }

      await Session.updateMany(
        {
          user: userId,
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

export const deactivateUserAccount = async (userId, password) => {
  const user = await User.findById(userId).select(
    "+password profilePhotoFileId",
  );

  if (!user || !user.isActive) {
    throw new AppError("User account is unavailable", 404);
  }

  const isPasswordValid = await comparePassword(password, user.password);

  if (!isPasswordValid) {
    throw new AppError("Invalid password", 401);
  }

  const oldFileId = user.profilePhotoFileId;
  const mongoSession = await mongoose.startSession();

  try {
    await mongoSession.withTransaction(async () => {
      const updatedUser = await User.updateOne(
        {
          _id: userId,
          isActive: true,
          password: user.password,
        },
        {
          $set: {
            isActive: false,
            profilePhoto: null,
            profilePhotoFileId: null,
          },
        },
        { session: mongoSession },
      );

      if (updatedUser.matchedCount !== 1) {
        throw new AppError(
          "Account is unavailable or has already been deactivated",
          409,
        );
      }

      await Session.updateMany(
        {
          user: userId,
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

  if (oldFileId) {
    try {
      await deleteImage(oldFileId);
    } catch {}
  }

  return true;
};

export const updateUserProfile = async (userId, profileData) => {
  const allowedUpdates = {};

  if (profileData.name !== undefined) {
    allowedUpdates.name = profileData.name;
  }

  if (profileData.profilePhoto !== undefined) {
    allowedUpdates.profilePhoto = profileData.profilePhoto;
  }

  const updatedUser = await User.findOneAndUpdate(
    {
      _id: userId,
      isActive: true,
    },
    {
      $set: allowedUpdates,
    },
    {
      new: true,
      runValidators: true,
    },
  ).select("-password");

  if (!updatedUser) {
    throw new AppError("User account is unavailable", 404);
  }

  return updatedUser;
};

export const uploadUserProfilePhoto = async (userId, file) => {
  if (!file || !file.buffer) {
    throw new AppError("Profile photo is required", 400);
  }

  const uploadedImage = await uploadImage({
    fileBuffer: file.buffer,
    fileName: file.originalname,
    folder: "/novacart/profile-photos",
  });

  let existingUser;
  let updatedUser;

  try {
    existingUser = await User.findOne({
      _id: userId,
      isActive: true,
    }).select("profilePhotoFileId");

    if (!existingUser) {
      throw new AppError("User account is unavailable", 404);
    }

    updatedUser = await User.findOneAndUpdate(
      {
        _id: userId,
        isActive: true,
      },
      {
        $set: {
          profilePhoto: uploadedImage.url,
          profilePhotoFileId: uploadedImage.fileId,
        },
      },
      {
        new: true,
        runValidators: true,
      },
    ).select("-password");

    if (!updatedUser) {
      throw new AppError("User account is unavailable", 404);
    }
  } catch (error) {
    try {
      await deleteImage(uploadedImage.fileId);
    } catch {}

    throw error;
  }

  if (
    existingUser.profilePhotoFileId &&
    existingUser.profilePhotoFileId !== uploadedImage.fileId
  ) {
    try {
      await deleteImage(existingUser.profilePhotoFileId);
    } catch {}
  }

  return updatedUser;
};

export const getUserProfile = async (userId) => {
  const user = await User.findOne({
    _id: userId,
    isActive: true,
  }).select("-password");

  if (!user) {
    throw new AppError("User account is unavailable", 404);
  }

  return user;
};

export const removeUserProfilePhoto = async (userId) => {
  const user = await User.findOne({
    _id: userId,
    isActive: true,
  }).select("profilePhotoFileId");

  if (!user) {
    throw new AppError("User account is unavailable", 404);
  }

  const oldFileId = user.profilePhotoFileId;

  const updatedUser = await User.findOneAndUpdate(
    {
      _id: userId,
      isActive: true,
    },
    {
      $set: {
        profilePhoto: null,
        profilePhotoFileId: null,
      },
    },
    {
      new: true,
      runValidators: true,
    },
  ).select("-password");

  if (!updatedUser) {
    throw new AppError("User account is unavailable", 404);
  }

  if (oldFileId) {
    try {
      await deleteImage(oldFileId);
    } catch {}
  }

  return updatedUser;
};
