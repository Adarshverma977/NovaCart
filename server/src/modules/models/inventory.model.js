import mongoose from "mongoose";

const inventorySchema = new mongoose.Schema(
  {
    sku: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    variantId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    lowStockThreshold: {
      type: Number,
      default: 5,
      min: 0,
      validate: Number.isSafeInteger,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

inventorySchema.index({ sku: 1 }, { unique: true });
inventorySchema.index({ seller: 1, updatedAt: -1 });
inventorySchema.index({ product: 1, variantId: 1 }, { unique: true });

const Inventory = mongoose.model("Inventory", inventorySchema);

export default Inventory;
