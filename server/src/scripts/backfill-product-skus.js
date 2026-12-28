import mongoose from "mongoose";
import { env } from "../config/env.js";
import Product from "../modules/models/product.model.js";
import ProductSku from "../modules/models/product-sku.model.js";

const backfillProductSkus = async () => {
  await mongoose.connect(env.MONGODB_URI);

  const products = await Product.find({}).select("_id seller variants").lean();

  const skuOwners = new Map();
  const reservations = [];

  for (const product of products) {
    for (const variant of product.variants) {
      const sku = variant.sku.trim().toUpperCase();

      if (skuOwners.has(sku)) {
        throw new Error(
          `Duplicate SKU detected: ${sku}. Products: ${skuOwners.get(sku)} and ${product._id}`,
        );
      }

      skuOwners.set(sku, product._id.toString());

      reservations.push({
        sku,
        product: product._id,
        variantId: variant._id,
        seller: product.seller,
      });
    }
  }

  const existingReservations = await ProductSku.find({})
    .select("sku product")
    .lean();

  const existingMap = new Map(
    existingReservations.map((item) => [item.sku, item.product.toString()]),
  );

  for (const reservation of reservations) {
    const existingProductId = existingMap.get(reservation.sku);

    if (
      existingProductId &&
      existingProductId !== reservation.product.toString()
    ) {
      throw new Error(
        `SKU ${reservation.sku} is already assigned to another product`,
      );
    }
  }

  const operations = reservations.map((reservation) => ({
    updateOne: {
      filter: {
        sku: reservation.sku,
      },
      update: {
        $setOnInsert: reservation,
      },
      upsert: true,
    },
  }));

  if (operations.length) {
    await ProductSku.bulkWrite(operations, { ordered: true });
  }

  console.log(
    `SKU backfill completed. Products: ${products.length}, SKUs: ${reservations.length}`,
  );
};

try {
  await backfillProductSkus();
} catch (error) {
  console.error("SKU backfill failed:", error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
