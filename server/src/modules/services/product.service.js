import mongoose from "mongoose";
import Product from "../models/product.model.js";
import ProductSku from "../models/product-sku.model.js";
import Category from "../models/category.model.js";
import User from "../models/user.model.js";
import AppError from "../../shared/errors/AppError.js";
import {
  uploadImage,
  deleteImage,
} from "../../infrastructure/storage/imagekit.service.js";

const editableStatuses = ["draft", "rejected"];

const createSlug = (value) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const normalizeVariants = (variants) =>
  variants.map((variant) => ({
    ...variant,
    sku: variant.sku.trim().toUpperCase(),
  }));

const validateProductCategories = async (
  categoryId,
  subcategoryId,
  session = null,
) => {
  let categoryQuery = Category.findOne({
    _id: categoryId,
    parent: null,
    isActive: true,
  });

  if (session) categoryQuery = categoryQuery.session(session);

  const category = await categoryQuery;

  if (!category) {
    throw new AppError("Active parent category not found", 404);
  }

  if (subcategoryId) {
    let subcategoryQuery = Category.findOne({
      _id: subcategoryId,
      parent: categoryId,
      isActive: true,
    });

    if (session) subcategoryQuery = subcategoryQuery.session(session);

    const subcategory = await subcategoryQuery;

    if (!subcategory) {
      throw new AppError(
        "Subcategory does not belong to the selected category",
        400,
      );
    }
  }
};

const validateSeller = async (sellerId, session = null) => {
  let sellerQuery = User.findOne({
    _id: sellerId,
    role: "seller",
    isActive: true,
    isEmailVerified: true,
  });

  if (session) sellerQuery = sellerQuery.session(session);

  const seller = await sellerQuery;

  if (!seller) {
    throw new AppError("Active verified seller account required", 403);
  }
};

const generateUniqueSlug = async (
  name,
  sellerId,
  excludeId = null,
  session = null,
) => {
  const baseSlug = createSlug(name);

  if (!baseSlug) {
    throw new AppError("Invalid product name", 400);
  }

  let slug = baseSlug;
  let counter = 1;

  while (true) {
    let query = Product.exists({
      seller: sellerId,
      slug,
      ...(excludeId ? { _id: { $ne: excludeId } } : {}),
    });

    if (session) query = query.session(session);

    if (!(await query)) return slug;

    slug = `${baseSlug}-${counter++}`;
  }
};

const reserveProductSkus = async (product, sellerId, variants, session) => {
  const skus = variants.map((variant) => variant.sku);

  if (new Set(skus).size !== skus.length) {
    throw new AppError("Duplicate SKUs are not allowed", 409);
  }

  const existing = await ProductSku.find({
    sku: { $in: skus },
  }).session(session);

  if (existing.length) {
    throw new AppError("One or more SKUs already exist", 409);
  }

  await ProductSku.insertMany(
    variants.map((variant) => ({
      sku: variant.sku,
      product: product._id,
      variantId: variant._id,
      seller: sellerId,
    })),
    {
      session,
      ordered: true,
    },
  );
};

const syncProductSkus = async (
  product,
  sellerId,
  oldVariants,
  newVariants,
  session,
) => {
  const oldSkuMap = new Map(
    oldVariants.map((variant) => [variant.sku, variant]),
  );

  const newSkuMap = new Map(
    newVariants.map((variant) => [variant.sku, variant]),
  );

  if (newSkuMap.size !== newVariants.length) {
    throw new AppError("Duplicate SKUs are not allowed", 409);
  }

  const addedVariants = newVariants.filter(
    (variant) => !oldSkuMap.has(variant.sku),
  );

  const removedSkus = oldVariants
    .filter((variant) => !newSkuMap.has(variant.sku))
    .map((variant) => variant.sku);

  if (addedVariants.length) {
    const existing = await ProductSku.find({
      sku: { $in: addedVariants.map((variant) => variant.sku) },
    }).session(session);

    if (existing.length) {
      throw new AppError("One or more SKUs already exist", 409);
    }
  }

  if (removedSkus.length) {
    await ProductSku.deleteMany({
      product: product._id,
      sku: { $in: removedSkus },
    }).session(session);
  }

  if (addedVariants.length) {
    await ProductSku.insertMany(
      addedVariants.map((variant) => ({
        sku: variant.sku,
        product: product._id,
        variantId: variant._id,
        seller: sellerId,
      })),
      {
        session,
        ordered: true,
      },
    );
  }

  const retainedVariants = newVariants.filter((variant) =>
    oldSkuMap.has(variant.sku),
  );

  for (const variant of retainedVariants) {
    await ProductSku.updateOne(
      {
        product: product._id,
        sku: variant.sku,
      },
      {
        $set: {
          variantId: variant._id,
        },
      },
      { session },
    );
  }
};

const getPagination = (page, limit, total) => {
  const totalPages = Math.ceil(total / limit);

  return {
    page,
    limit,
    total,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1 && total > 0,
  };
};

export const createProduct = async (sellerId, productData) => {
  const session = await mongoose.startSession();
  let createdProduct;

  try {
    await session.withTransaction(async () => {
      await validateSeller(sellerId, session);

      await validateProductCategories(
        productData.category,
        productData.subcategory,
        session,
      );

      const variants = normalizeVariants(productData.variants);

      const slug = await generateUniqueSlug(
        productData.name,
        sellerId,
        null,
        session,
      );

      const [product] = await Product.create(
        [
          {
            ...productData,
            variants,
            seller: sellerId,
            slug,
            images: [],
            status: "draft",
          },
        ],
        { session },
      );

      await reserveProductSkus(product, sellerId, product.variants, session);

      createdProduct = product;
    });

    return createdProduct;
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError("Product slug or SKU already exists", 409);
    }

    throw error;
  } finally {
    await session.endSession();
  }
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
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
  ]);

  return {
    products,
    pagination: getPagination(page, limit, total),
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
  const match = { status: "active" };

  if (category) {
    match.category = new mongoose.Types.ObjectId(category);
  }

  if (subcategory) {
    match.subcategory = new mongoose.Types.ObjectId(subcategory);
  }

  if (search) {
    match.$text = { $search: search };
  }

  const priceConditions = [{ $eq: ["$$variant.isActive", true] }];

  if (minPrice !== undefined) {
    priceConditions.push({
      $gte: ["$$variant.price", minPrice],
    });
  }

  if (maxPrice !== undefined) {
    priceConditions.push({
      $lte: ["$$variant.price", maxPrice],
    });
  }

  const sortOptions = {
    newest: { createdAt: -1, _id: -1 },
    oldest: { createdAt: 1, _id: 1 },
    priceLowToHigh: { minimumActivePrice: 1, _id: 1 },
    priceHighToLow: { minimumActivePrice: -1, _id: -1 },
  };

  const skip = (page - 1) * limit;

  const pipeline = [
    { $match: match },
    {
      $addFields: {
        eligibleVariants: {
          $filter: {
            input: "$variants",
            as: "variant",
            cond: { $and: priceConditions },
          },
        },
      },
    },
    {
      $match: {
        "eligibleVariants.0": { $exists: true },
      },
    },
    {
      $addFields: {
        minimumActivePrice: {
          $min: "$eligibleVariants.price",
        },
      },
    },
    {
      $facet: {
        products: [
          { $sort: sortOptions[sort] },
          { $skip: skip },
          { $limit: limit },
          {
            $project: {
              name: 1,
              slug: 1,
              description: 1,
              brand: 1,
              images: 1,
              variants: "$eligibleVariants",
              category: 1,
              subcategory: 1,
              averageRating: 1,
              reviewCount: 1,
              createdAt: 1,
              minimumActivePrice: 1,
            },
          },
        ],
        total: [{ $count: "count" }],
      },
    },
  ];

  const [result] = await Product.aggregate(pipeline);

  const products = result?.products ?? [];

  await Product.populate(products, [
    { path: "category", select: "name slug" },
    { path: "subcategory", select: "name slug" },
  ]);

  const total = result?.total?.[0]?.count ?? 0;

  return {
    products,
    pagination: getPagination(page, limit, total),
  };
};

export const getProductById = async (productId, sellerId = null) => {
  const filter = { _id: productId };

  if (sellerId) filter.seller = sellerId;

  const product = await Product.findOne(filter)
    .populate("category", "name slug")
    .populate("subcategory", "name slug")
    .populate("seller", "name")
    .select(
      "name slug description brand images variants category subcategory seller averageRating reviewCount status createdAt",
    )
    .lean();

  if (!product) {
    throw new AppError("Product not found", 404);
  }

  return product;
};

export const updateProduct = async (productId, sellerId, updateData) => {
  const session = await mongoose.startSession();
  let updatedProduct;

  try {
    await session.withTransaction(async () => {
      await validateSeller(sellerId, session);

      const product = await Product.findOne({
        _id: productId,
        seller: sellerId,
      }).session(session);

      if (!product) {
        throw new AppError("Product not found", 404);
      }

      if (!editableStatuses.includes(product.status)) {
        throw new AppError(
          "Only draft or rejected products can be edited",
          409,
        );
      }

      if (
        updateData.category !== undefined ||
        updateData.subcategory !== undefined
      ) {
        await validateProductCategories(
          updateData.category ?? product.category,
          updateData.subcategory !== undefined
            ? updateData.subcategory
            : product.subcategory,
          session,
        );
      }

      const oldVariants = product.variants.map((variant) => ({
        sku: variant.sku,
        _id: variant._id,
      }));

      const updatedFields = { ...updateData };

      if (updateData.name !== undefined) {
        updatedFields.slug = await generateUniqueSlug(
          updateData.name,
          sellerId,
          productId,
          session,
        );
      }

      if (updateData.variants) {
        updatedFields.variants = normalizeVariants(updateData.variants);
      }

      Object.assign(product, updatedFields);

      await product.save({ session });

      if (updateData.variants) {
        await syncProductSkus(
          product,
          sellerId,
          oldVariants,
          product.variants,
          session,
        );
      }

      updatedProduct = product;
    });

    return updatedProduct;
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError("Product slug or SKU already exists", 409);
    }

    throw error;
  } finally {
    await session.endSession();
  }
};

export const submitProductForReview = async (productId, sellerId) => {
  const product = await Product.findOneAndUpdate(
    {
      _id: productId,
      seller: sellerId,
      status: { $in: editableStatuses },
      "images.0": { $exists: true },
    },
    {
      $set: {
        status: "pending_review",
        rejectionReason: null,
      },
    },
    {
      new: true,
      runValidators: true,
    },
  );

  if (product) return product;

  const existingProduct = await Product.findOne({
    _id: productId,
    seller: sellerId,
  }).select("status images");

  if (!existingProduct) {
    throw new AppError("Product not found", 404);
  }

  if (!editableStatuses.includes(existingProduct.status)) {
    throw new AppError("Product cannot be submitted for review", 409);
  }

  throw new AppError("At least one product image is required", 400);
};

export const reviewProduct = async (
  productId,
  status,
  rejectionReason = null,
) => {
  if (!["active", "rejected"].includes(status)) {
    throw new AppError("Invalid product review status", 400);
  }

  const product = await Product.findOneAndUpdate(
    {
      _id: productId,
      status: "pending_review",
    },
    {
      $set: {
        status,
        rejectionReason: status === "rejected" ? rejectionReason : null,
      },
    },
    {
      new: true,
      runValidators: true,
    },
  );

  if (!product) {
    throw new AppError("Pending product not found", 404);
  }

  return product;
};

export const deleteProduct = async (productId, sellerId) => {
  const session = await mongoose.startSession();
  let deletedProduct;

  try {
    await session.withTransaction(async () => {
      const product = await Product.findOneAndDelete(
        {
          _id: productId,
          seller: sellerId,
          status: { $in: ["draft", "rejected", "archived"] },
        },
        { session },
      );

      if (!product) {
        throw new AppError(
          "Product not found or cannot be deleted in its current status",
          404,
        );
      }

      await ProductSku.deleteMany({ product: product._id }, { session });

      deletedProduct = product;
    });
  } finally {
    await session.endSession();
  }

  await Promise.all(
    deletedProduct.images.map(async (image) => {
      try {
        await deleteImage(image.fileId);
      } catch {}
    }),
  );

  return true;
};

export const uploadProductImages = async (productId, sellerId, files) => {
  if (!files?.length) {
    throw new AppError("At least one product image is required", 400);
  }

  if (files.length > 10) {
    throw new AppError("Maximum 10 images are allowed", 400);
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
        isPrimary: false,
      });
    }

    const newImages = uploadedImages.map((image, index) => ({
      ...image,
      isPrimary: {
        $and: [{ $eq: [{ $size: "$images" }, 0] }, { $eq: [index, 0] }],
      },
    }));

    const product = await Product.findOneAndUpdate(
      {
        _id: productId,
        seller: sellerId,
        status: { $in: editableStatuses },
        $expr: {
          $lte: [
            {
              $add: [
                { $size: { $ifNull: ["$images", []] } },
                uploadedImages.length,
              ],
            },
            10,
          ],
        },
      },
      [
        {
          $set: {
            images: {
              $concatArrays: [{ $ifNull: ["$images", []] }, newImages],
            },
          },
        },
      ],
      {
        new: true,
      },
    );

    if (!product) {
      throw new AppError(
        "Product not found, not editable, or image limit exceeded",
        409,
      );
    }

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
    status: { $in: editableStatuses },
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
