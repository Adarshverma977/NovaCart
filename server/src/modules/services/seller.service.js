import mongoose from "mongoose";
import Seller from "../models/seller.model.js";
import Address from "../models/address.model.js";
import User from "../models/user.model.js";
import AppError from "../../shared/errors/AppError.js";

const createSlug = (value) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const validateBusinessAddress = async (userId, addressId) => {
  if (!addressId) return;

  if (!mongoose.isValidObjectId(addressId)) {
    throw new AppError("Invalid business address ID", 400);
  }

  const address = await Address.exists({
    _id: addressId,
    user: userId,
  });

  if (!address) {
    throw new AppError("Business address not found", 404);
  }
};

export const createSellerProfile = async (userId, data) => {
  const user = await User.findById(userId).select("role isActive");

  if (!user || !user.isActive) {
    throw new AppError("User account is unavailable", 401);
  }

  if (user.role !== "seller") {
    throw new AppError("Seller account is required", 403);
  }

  const existingSeller = await Seller.exists({ user: userId });

  if (existingSeller) {
    throw new AppError("Seller profile already exists", 409);
  }

  await validateBusinessAddress(userId, data.businessAddress);

  const slug = createSlug(data.slug || data.storeName);

  if (!slug) {
    throw new AppError("Invalid store name or slug", 400);
  }

  try {
    return await Seller.create({
      ...data,
      user: userId,
      slug,
      status: "pending",
    });
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError("Store name or seller profile already exists", 409);
    }

    throw error;
  }
};

export const getMySellerProfile = async (userId) => {
  const seller = await Seller.findOne({ user: userId })
    .populate("businessAddress")
    .lean();

  if (!seller) {
    throw new AppError("Seller profile not found", 404);
  }

  return seller;
};

export const updateSellerProfile = async (userId, updateData) => {
  const seller = await Seller.findOne({ user: userId });

  if (!seller) {
    throw new AppError("Seller profile not found", 404);
  }

  if (seller.status === "suspended") {
    throw new AppError("Suspended seller profile cannot be updated", 403);
  }

  if (updateData.businessAddress !== undefined) {
    await validateBusinessAddress(userId, updateData.businessAddress);
  }

  const updatedFields = { ...updateData };

  if (updateData.storeName !== undefined && updateData.slug === undefined) {
    updatedFields.slug = createSlug(updateData.storeName);
  } else if (updateData.slug !== undefined) {
    updatedFields.slug = createSlug(updateData.slug);
  }

  if (seller.status === "approved") {
    updatedFields.status = "pending";
    updatedFields.approvedAt = null;
    updatedFields.approvedBy = null;
    updatedFields.rejectionReason = null;
  }

  try {
    const updatedSeller = await Seller.findOneAndUpdate(
      { user: userId },
      { $set: updatedFields },
      {
        new: true,
        runValidators: true,
      },
    );

    return updatedSeller;
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError("Store slug already exists", 409);
    }

    throw error;
  }
};

export const getPublicSellerProfile = async (slug) => {
  const seller = await Seller.findOne({
    slug,
    status: "approved",
  })
    .populate("user", "name profilePhoto")
    .select(
      "storeName slug description logo businessEmail businessPhone user createdAt",
    )
    .lean();

  if (!seller || !seller.user) {
    throw new AppError("Store not found", 404);
  }

  return seller;
};

export const getSellerApplications = async ({
  page = 1,
  limit = 20,
  status = "pending",
} = {}) => {
  const filter = {};

  if (status !== "all") {
    filter.status = status;
  }

  const skip = (page - 1) * limit;

  const [sellers, total] = await Promise.all([
    Seller.find(filter)
      .populate("user", "name email")
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Seller.countDocuments(filter),
  ]);

  const totalPages = Math.ceil(total / limit);

  return {
    sellers,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1 && total > 0,
    },
  };
};

export const reviewSellerApplication = async (
  adminId,
  sellerId,
  status,
  rejectionReason,
) => {
  if (!mongoose.isValidObjectId(sellerId)) {
    throw new AppError("Invalid seller ID", 400);
  }

  const seller = await Seller.findById(sellerId);

  if (!seller) {
    throw new AppError("Seller application not found", 404);
  }

  if (seller.status === "suspended") {
    throw new AppError("Suspended seller cannot be reviewed", 409);
  }

  if (seller.status !== "pending") {
    throw new AppError("Seller application has already been reviewed", 409);
  }

  seller.status = status;
  seller.rejectionReason = status === "rejected" ? rejectionReason : null;
  seller.approvedAt = status === "approved" ? new Date() : null;
  seller.approvedBy = status === "approved" ? adminId : null;

  await seller.save();

  return seller;
};

export const suspendSeller = async (sellerId, reason) => {
  if (!mongoose.isValidObjectId(sellerId)) {
    throw new AppError("Invalid seller ID", 400);
  }

  const seller = await Seller.findById(sellerId);

  if (!seller) {
    throw new AppError("Seller not found", 404);
  }

  if (seller.status !== "approved") {
    throw new AppError("Only approved sellers can be suspended", 409);
  }

  seller.status = "suspended";
  seller.rejectionReason = reason;
  seller.approvedAt = null;
  seller.approvedBy = null;

  await seller.save();

  return seller;
};
