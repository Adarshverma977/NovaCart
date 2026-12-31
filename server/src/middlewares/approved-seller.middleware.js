import Seller from "../modules/models/seller.model.js";
import AppError from "../shared/errors/AppError.js";
import asyncHandler from "../shared/utils/asyncHandler.js";

const requireApprovedSeller = asyncHandler(async (req, res, next) => {
  const seller = await Seller.findOne({
    user: req.user._id,
  }).select("_id status");

  if (!seller) {
    throw new AppError(
      "Seller profile not found. Complete seller onboarding first",
      403,
    );
  }

  if (seller.status !== "approved") {
    throw new AppError(
      `Seller account is ${seller.status}. Product operations require approval`,
      403,
    );
  }

  req.seller = seller;

  next();
});

export default requireApprovedSeller;
