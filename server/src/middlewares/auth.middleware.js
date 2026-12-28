import User from "../modules/models/user.model.js";
import AppError from "../shared/errors/AppError.js";
import asyncHandler from "../shared/utils/asyncHandler.js";
import { verifyAccessToken } from "../shared/utils/token.util.js";

const authenticateUser = async (req, optional = false) => {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    if (optional) return null;
    throw new AppError("Authentication required", 401);
  }

  if (!authHeader.startsWith("Bearer ")) {
    throw new AppError("Invalid authorization header", 401);
  }

  const token = authHeader.slice(7).trim();

  if (!token) {
    throw new AppError("Access token is required", 401);
  }

  let decoded;

  try {
    decoded = verifyAccessToken(token);
  } catch {
    throw new AppError("Invalid or expired access token", 401);
  }

  const user = await User.findById(decoded.userId);

  if (!user || !user.isActive) {
    throw new AppError("User account is unavailable", 401);
  }

  req.user = user;

  return user;
};

export const protect = asyncHandler(async (req, res, next) => {
  await authenticateUser(req);
  next();
});

export const optionalProtect = asyncHandler(async (req, res, next) => {
  await authenticateUser(req, true);
  next();
});

export default protect;
