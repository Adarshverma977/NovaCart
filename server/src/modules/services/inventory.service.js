import mongoose from "mongoose";
import Product from "../models/product.model.js";
import ProductSku from "../models/product-sku.model.js";
import Inventory from "../models/inventory.model.js";
import StockMovement from "../models/stock-movement.model.js";
import AppError from "../../shared/errors/AppError.js";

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

const getSkuRecord = async (sku, session = null) => {
  let skuQuery = ProductSku.findOne({ sku }).lean();

  if (session) skuQuery = skuQuery.session(session);

  const skuRecord = await skuQuery;

  if (!skuRecord) {
    throw new AppError("SKU not found", 404);
  }

  return skuRecord;
};

const getInventoryThreshold = async (sku, session = null) => {
  let query = Inventory.findOne({ sku }).select("lowStockThreshold").lean();

  if (session) query = query.session(session);

  const inventory = await query;

  return inventory?.lowStockThreshold ?? 5;
};

const getInventoryStatus = (stock, threshold) => {
  if (stock === 0) return "out_of_stock";
  if (stock <= threshold) return "low_stock";
  return "in_stock";
};

const buildInventoryItem = (product, variant, threshold) => ({
  sku: variant.sku,
  product: product._id,
  productName: product.name,
  productSlug: product.slug,
  variantId: variant._id,
  attributes: variant.attributes,
  price: variant.price,
  stock: variant.stock,
  lowStockThreshold: threshold,
  stockStatus: getInventoryStatus(variant.stock, threshold),
  productStatus: product.status,
  seller: product.seller,
  updatedAt: variant.updatedAt ?? product.updatedAt,
});

export const getSellerInventory = async (
  sellerId,
  { page = 1, limit = 20, search, stockStatus = "all" } = {},
) => {
  const filter = {
    seller: sellerId,
    status: { $ne: "archived" },
  };

  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: "i" } },
      { "variants.sku": { $regex: search, $options: "i" } },
    ];
  }

  const products = await Product.find(filter)
    .select("name slug seller status variants updatedAt")
    .sort({ updatedAt: -1, _id: -1 })
    .lean();

  const skus = products.flatMap((product) =>
    product.variants.map((variant) => variant.sku),
  );

  const inventoryRecords = await Inventory.find({
    sku: { $in: skus },
  })
    .select("sku lowStockThreshold")
    .lean();

  const thresholdMap = new Map(
    inventoryRecords.map((record) => [record.sku, record.lowStockThreshold]),
  );

  let items = products.flatMap((product) =>
    product.variants.map((variant) =>
      buildInventoryItem(product, variant, thresholdMap.get(variant.sku) ?? 5),
    ),
  );

  if (stockStatus === "low") {
    items = items.filter((item) => item.stockStatus === "low_stock");
  }

  if (stockStatus === "out") {
    items = items.filter((item) => item.stockStatus === "out_of_stock");
  }

  const total = items.length;
  const skip = (page - 1) * limit;

  return {
    inventory: items.slice(skip, skip + limit),
    pagination: getPagination(page, limit, total),
  };
};

export const getAdminInventory = async ({
  page = 1,
  limit = 20,
  search,
  stockStatus = "all",
  seller,
} = {}) => {
  const filter = {
    status: { $ne: "archived" },
  };

  if (seller) filter.seller = seller;

  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: "i" } },
      { "variants.sku": { $regex: search, $options: "i" } },
    ];
  }

  const products = await Product.find(filter)
    .select("name slug seller status variants updatedAt")
    .populate("seller", "name email")
    .sort({ updatedAt: -1, _id: -1 })
    .lean();

  const skus = products.flatMap((product) =>
    product.variants.map((variant) => variant.sku),
  );

  const inventoryRecords = await Inventory.find({
    sku: { $in: skus },
  })
    .select("sku lowStockThreshold")
    .lean();

  const thresholdMap = new Map(
    inventoryRecords.map((record) => [record.sku, record.lowStockThreshold]),
  );

  let items = products.flatMap((product) =>
    product.variants.map((variant) => ({
      ...buildInventoryItem(
        product,
        variant,
        thresholdMap.get(variant.sku) ?? 5,
      ),
      sellerDetails: product.seller,
    })),
  );

  if (stockStatus === "low") {
    items = items.filter((item) => item.stockStatus === "low_stock");
  }

  if (stockStatus === "out") {
    items = items.filter((item) => item.stockStatus === "out_of_stock");
  }

  const total = items.length;
  const skip = (page - 1) * limit;

  return {
    inventory: items.slice(skip, skip + limit),
    pagination: getPagination(page, limit, total),
  };
};

export const adjustStock = async (
  sku,
  sellerId,
  performedBy,
  { type, quantity, reason },
) => {
  const session = await mongoose.startSession();
  let result;

  try {
    await session.withTransaction(async () => {
      const skuRecord = await getSkuRecord(sku, session);

      if (skuRecord.seller.toString() !== sellerId.toString()) {
        throw new AppError("Inventory item not found", 404);
      }

      const product = await Product.findOne({
        _id: skuRecord.product,
        seller: sellerId,
      }).session(session);

      if (!product) {
        throw new AppError("Product not found", 404);
      }

      const variant = product.variants.id(skuRecord.variantId);

      if (!variant || variant.sku !== sku) {
        throw new AppError("Product variant not found", 404);
      }

      const previousStock = variant.stock;
      let newStock = previousStock;

      if (type === "increase") {
        newStock = previousStock + quantity;
      } else if (type === "decrease") {
        newStock = previousStock - quantity;
      } else {
        newStock = quantity;
      }

      if (!Number.isSafeInteger(newStock) || newStock < 0) {
        throw new AppError("Insufficient stock or invalid stock quantity", 400);
      }

      variant.stock = newStock;

      await product.save({ session });

      await Inventory.updateOne(
        { sku },
        {
          $setOnInsert: {
            sku,
            product: product._id,
            variantId: variant._id,
            seller: sellerId,
          },
        },
        {
          upsert: true,
          session,
        },
      );

      const [movement] = await StockMovement.create(
        [
          {
            sku,
            product: product._id,
            variantId: variant._id,
            seller: sellerId,
            performedBy,
            type,
            previousStock,
            quantity,
            newStock,
            reason,
          },
        ],
        { session },
      );

      const threshold = await getInventoryThreshold(sku, session);

      result = {
        sku,
        previousStock,
        newStock,
        lowStockThreshold: threshold,
        stockStatus: getInventoryStatus(newStock, threshold),
        movement,
      };
    });

    return result;
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError("Inventory record conflict. Please retry", 409);
    }

    throw error;
  } finally {
    await session.endSession();
  }
};

export const updateStockThreshold = async (
  sku,
  sellerId,
  lowStockThreshold,
) => {
  const skuRecord = await getSkuRecord(sku);

  if (skuRecord.seller.toString() !== sellerId.toString()) {
    throw new AppError("Inventory item not found", 404);
  }

  const product = await Product.findOne({
    _id: skuRecord.product,
    seller: sellerId,
  });

  if (!product) {
    throw new AppError("Product not found", 404);
  }

  const variant = product.variants.id(skuRecord.variantId);

  if (!variant || variant.sku !== sku) {
    throw new AppError("Product variant not found", 404);
  }

  const inventory = await Inventory.findOneAndUpdate(
    { sku },
    {
      $set: {
        product: product._id,
        variantId: variant._id,
        seller: sellerId,
        lowStockThreshold,
      },
    },
    {
      new: true,
      upsert: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    },
  );

  return {
    sku,
    stock: variant.stock,
    lowStockThreshold: inventory.lowStockThreshold,
    stockStatus: getInventoryStatus(variant.stock, inventory.lowStockThreshold),
  };
};

export const getStockMovements = async (
  sku,
  sellerId,
  { page = 1, limit = 20, type } = {},
) => {
  const skuRecord = await getSkuRecord(sku);

  if (skuRecord.seller.toString() !== sellerId.toString()) {
    throw new AppError("Inventory item not found", 404);
  }

  const filter = {
    sku,
    seller: sellerId,
  };

  if (type) filter.type = type;

  const skip = (page - 1) * limit;

  const [movements, total] = await Promise.all([
    StockMovement.find(filter)
      .populate("performedBy", "name email")
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    StockMovement.countDocuments(filter),
  ]);

  return {
    movements,
    pagination: getPagination(page, limit, total),
  };
};
