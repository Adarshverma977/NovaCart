import Session from "../models/session.model.js";
import AppError from "../../shared/errors/AppError.js";

export const getUserSessions = async (userId) => {
  const sessions = await Session.find({
    user: userId,
    revokedAt: null,
    expiresAt: { $gt: new Date() },
  })
    .select("_id createdAt expiresAt")
    .sort({ createdAt: -1 })
    .lean();

  return sessions;
};

export const revokeUserSession = async (userId, sessionId) => {
  const session = await Session.findOne({
    _id: sessionId,
    user: userId,
    revokedAt: null,
    expiresAt: { $gt: new Date() },
  });

  if (!session) {
    throw new AppError("Active session not found", 404);
  }

  await Session.updateMany(
    {
      user: userId,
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
