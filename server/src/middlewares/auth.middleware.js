import User from "../modules/models/user.model.js";
import AppError from "../shared/errors/AppError.js";
import asyncHandler from "../shared/utils/asyncHandler.js";
import { verifyAccessToken } from "../shared/utils/token.util.js";

const protect = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new AppError("Authentication required", 401);
  }

  const token = authHeader.split(" ")[1];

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

  next();
});

export default protect;
