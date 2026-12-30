import mongoose from "mongoose";
import Wishlist from "../models/wishlist.model.js";
import Product from "../models/product.model.js";
import AppError from "../../shared/errors/AppError.js";

const validateProductId = (productId) => {
  if (!mongoose.isValidObjectId(productId)) {
    throw new AppError("Invalid product ID", 400);
  }
};

const getPopulatedWishlist = async (userId) => {
  const wishlist = await Wishlist.findOne({ user: userId }).populate({
    path: "products",
    select: "name slug brand images status averageRating reviewCount variants",
  });

  if (!wishlist) {
    return {
      products: [],
      totalProducts: 0,
    };
  }

  const products = wishlist.products
    .map((product) => {
      if (!product) {
        return null;
      }

      const hasAvailableVariant = product.variants.some(
        (variant) => variant.isActive && variant.stock > 0,
      );

      return {
        _id: product._id,
        name: product.name,
        slug: product.slug,
        brand: product.brand,
        images: product.images,
        averageRating: product.averageRating,
        reviewCount: product.reviewCount,
        isAvailable: product.status === "active" && hasAvailableVariant,
      };
    })
    .filter(Boolean);

  return {
    products,
    totalProducts: products.length,
  };
};

export const getWishlist = async (userId) => {
  return getPopulatedWishlist(userId);
};

export const addWishlistProduct = async (userId, productId) => {
  validateProductId(productId);

  const product = await Product.findOne({
    _id: productId,
    status: "active",
  }).select("_id");

  if (!product) {
    throw new AppError("Product not found or unavailable", 404);
  }

  try {
    await Wishlist.findOneAndUpdate(
      { user: userId },
      {
        $setOnInsert: { user: userId },
        $addToSet: { products: product._id },
      },
      {
        upsert: true,
        new: true,
        runValidators: true,
      },
    );
  } catch (error) {
    if (error.code === 11000) {
      await Wishlist.findOneAndUpdate(
        { user: userId },
        {
          $addToSet: { products: product._id },
        },
        { new: true },
      );
    } else {
      throw error;
    }
  }

  return getPopulatedWishlist(userId);
};

export const removeWishlistProduct = async (userId, productId) => {
  validateProductId(productId);

  const wishlist = await Wishlist.findOneAndUpdate(
    {
      user: userId,
      products: productId,
    },
    {
      $pull: { products: productId },
    },
    {
      new: true,
    },
  );

  if (!wishlist) {
    throw new AppError("Wishlist product not found", 404);
  }

  return getPopulatedWishlist(userId);
};

export const clearWishlist = async (userId) => {
  await Wishlist.findOneAndUpdate({ user: userId }, { $set: { products: [] } });

  return getPopulatedWishlist(userId);
};
