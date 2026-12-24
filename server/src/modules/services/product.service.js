import mongoose from "mongoose";
import Product from "../models/product.model.js";
import Category from "../models/category.model.js";
import User from "../models/user.model.js";
import AppError from "../../shared/errors/AppError.js";
import {
  uploadImage,
  deleteImage,
} from "../../infrastructure/storage/imagekit.service.js";

const createSlug = (value) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const validateProductCategories = async (categoryId, subcategoryId) => {
  const category = await Category.findOne({
    _id: categoryId,
    parent: null,
    isActive: true,
  });

  if (!category) {
    throw new AppError("Active parent category not found", 404);
  }

  if (subcategoryId) {
    const subcategory = await Category.findOne({
      _id: subcategoryId,
      parent: categoryId,
      isActive: true,
    });

    if (!subcategory) {
      throw new AppError(
        "Subcategory does not belong to the selected category",
        400,
      );
    }
  }
};

const validateSeller = async (sellerId) => {
  const seller = await User.findOne({
    _id: sellerId,
    role: "seller",
    isActive: true,
    isEmailVerified: true,
  });

  if (!seller) {
    throw new AppError("Active verified seller account required", 403);
  }
};

const generateUniqueSlug = async (name, sellerId, excludeId = null) => {
  const baseSlug = createSlug(name);

  if (!baseSlug) {
    throw new AppError("Invalid product name", 400);
  }

  let slug = baseSlug;
  let counter = 1;

  while (
    await Product.exists({
      seller: sellerId,
      slug,
      ...(excludeId ? { _id: { $ne: excludeId } } : {}),
    })
  ) {
    slug = `${baseSlug}-${counter++}`;
  }

  return slug;
};

const validateUniqueSkus = async (variants, excludeProductId = null) => {
  const skus = variants.map((variant) => variant.sku.toUpperCase());

  if (new Set(skus).size !== skus.length) {
    throw new AppError("Duplicate SKUs are not allowed", 409);
  }

  const existingProduct = await Product.findOne({
    "variants.sku": { $in: skus },
    ...(excludeProductId ? { _id: { $ne: excludeProductId } } : {}),
  }).select("_id");

  if (existingProduct) {
    throw new AppError("One or more SKUs already exist", 409);
  }
};

export const createProduct = async (sellerId, productData) => {
  await validateSeller(sellerId);

  await validateProductCategories(
    productData.category,
    productData.subcategory,
  );

  await validateUniqueSkus(productData.variants);

  const slug = await generateUniqueSlug(productData.name, sellerId);

  return Product.create({
    ...productData,
    seller: sellerId,
    slug,
    images: [],
    status: "draft",
  });
};

export const getSellerProducts = async (
  sellerId,
  { page = 1, limit = 20, status, search } = {},
) => {
  const filter = { seller: sellerId };

  if (status) filter.status = status;

  if (search) {
    filter.$text = { $search: search };
  }

  const skip = (page - 1) * limit;

  const [products, total] = await Promise.all([
    Product.find(filter)
      .select("-__v")
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
  ]);

  return {
    products,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page < Math.ceil(total / limit),
      hasPreviousPage: page > 1 && total > 0,
    },
  };
};

export const getPublicProducts = async ({
  page = 1,
  limit = 20,
  category,
  subcategory,
  search,
  minPrice,
  maxPrice,
  sort = "newest",
} = {}) => {
  const filter = { status: "active" };

  if (category) filter.category = category;
  if (subcategory) filter.subcategory = subcategory;

  if (search) {
    filter.$text = { $search: search };
  }

  const variantFilter = {};

  if (minPrice !== undefined || maxPrice !== undefined) {
    variantFilter.price = {};

    if (minPrice !== undefined) {
      variantFilter.price.$gte = minPrice;
    }

    if (maxPrice !== undefined) {
      variantFilter.price.$lte = maxPrice;
    }
  }

  if (Object.keys(variantFilter).length) {
    filter.variants = {
      $elemMatch: {
        ...variantFilter,
        isActive: true,
      },
    };
  }

  const sortOptions = {
    newest: { createdAt: -1, _id: -1 },
    oldest: { createdAt: 1, _id: 1 },
    priceLowToHigh: { "variants.price": 1 },
    priceHighToLow: { "variants.price": -1 },
  };

  const skip = (page - 1) * limit;

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate("category", "name slug")
      .populate("subcategory", "name slug")
      .select(
        "name slug description brand images variants category subcategory averageRating reviewCount createdAt",
      )
      .sort(sortOptions[sort])
      .skip(skip)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
  ]);

  return {
    products,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page < Math.ceil(total / limit),
      hasPreviousPage: page > 1 && total > 0,
    },
  };
};

export const getProductById = async (productId, sellerId = null) => {
  const filter = { _id: productId };

  if (sellerId) filter.seller = sellerId;

  const product = await Product.findOne(filter)
    .populate("category", "name slug")
    .populate("subcategory", "name slug")
    .populate("seller", "name")
    .lean();

  if (!product) {
    throw new AppError("Product not found", 404);
  }

  return product;
};

export const updateProduct = async (productId, sellerId, updateData) => {
  const product = await Product.findOne({
    _id: productId,
    seller: sellerId,
  });

  if (!product) {
    throw new AppError("Product not found", 404);
  }

  if (["pending_review", "active"].includes(product.status)) {
    throw new AppError(
      "Product must be withdrawn from review before editing",
      409,
    );
  }

  if (updateData.category || updateData.subcategory !== undefined) {
    await validateProductCategories(
      updateData.category ?? product.category,
      updateData.subcategory !== undefined
        ? updateData.subcategory
        : product.subcategory,
    );
  }

  if (updateData.variants) {
    await validateUniqueSkus(updateData.variants, productId);
  }

  if (updateData.name) {
    updateData.slug = await generateUniqueSlug(
      updateData.name,
      sellerId,
      productId,
    );
  }

  Object.assign(product, updateData);

  return product.save();
};

export const submitProductForReview = async (productId, sellerId) => {
  const product = await Product.findOne({
    _id: productId,
    seller: sellerId,
  });

  if (!product) {
    throw new AppError("Product not found", 404);
  }

  if (!["draft", "rejected"].includes(product.status)) {
    throw new AppError("Product cannot be submitted for review", 409);
  }

  if (!product.images.length) {
    throw new AppError("At least one product image is required", 400);
  }

  product.status = "pending_review";
  product.rejectionReason = null;

  return product.save();
};

export const reviewProduct = async (
  productId,
  status,
  rejectionReason = null,
) => {
  if (!["active", "rejected"].includes(status)) {
    throw new AppError("Invalid product review status", 400);
  }

  const product = await Product.findOne({
    _id: productId,
    status: "pending_review",
  });

  if (!product) {
    throw new AppError("Pending product not found", 404);
  }

  product.status = status;
  product.rejectionReason = status === "rejected" ? rejectionReason : null;

  return product.save();
};

export const deleteProduct = async (productId, sellerId) => {
  const product = await Product.findOneAndDelete({
    _id: productId,
    seller: sellerId,
    status: { $in: ["draft", "rejected", "archived"] },
  });

  if (!product) {
    throw new AppError(
      "Product not found or cannot be deleted in its current status",
      404,
    );
  }

  for (const image of product.images) {
    try {
      await deleteImage(image.fileId);
    } catch {}
  }

  return true;
};

export const uploadProductImages = async (productId, sellerId, files) => {
  if (!files?.length) {
    throw new AppError("At least one product image is required", 400);
  }

  if (files.length > 10) {
    throw new AppError("Maximum 10 images are allowed", 400);
  }

  const product = await Product.findOne({
    _id: productId,
    seller: sellerId,
    status: { $in: ["draft", "rejected"] },
  });

  if (!product) {
    throw new AppError("Editable product not found", 404);
  }

  if (product.images.length + files.length > 10) {
    throw new AppError("A maximum of 10 product images is allowed", 400);
  }

  const uploadedImages = [];

  try {
    for (const file of files) {
      const uploaded = await uploadImage({
        fileBuffer: file.buffer,
        fileName: file.originalname,
        folder: `/novacart/products/${sellerId}/${productId}`,
      });

      uploadedImages.push({
        url: uploaded.url,
        fileId: uploaded.fileId,
        isPrimary: product.images.length === 0 && uploadedImages.length === 0,
      });
    }

    product.images.push(...uploadedImages);

    await product.save();

    return product.images;
  } catch (error) {
    await Promise.all(
      uploadedImages.map(async (image) => {
        try {
          await deleteImage(image.fileId);
        } catch {}
      }),
    );

    throw error;
  }
};

export const removeProductImage = async (productId, sellerId, fileId) => {
  const product = await Product.findOne({
    _id: productId,
    seller: sellerId,
    status: { $in: ["draft", "rejected"] },
  });

  if (!product) {
    throw new AppError("Editable product not found", 404);
  }

  const image = product.images.find((item) => item.fileId === fileId);

  if (!image) {
    throw new AppError("Product image not found", 404);
  }

  product.images = product.images.filter((item) => item.fileId !== fileId);

  if (image.isPrimary && product.images.length) {
    product.images[0].isPrimary = true;
  }

  await product.save();

  try {
    await deleteImage(fileId);
  } catch {}

  return product.images;
};
