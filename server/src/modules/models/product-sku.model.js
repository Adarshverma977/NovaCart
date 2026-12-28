import mongoose from "mongoose";

const productSkuSchema = new mongoose.Schema(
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
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

productSkuSchema.index({ sku: 1 }, { unique: true });
productSkuSchema.index({ product: 1 });
productSkuSchema.index({ seller: 1, product: 1 });

const ProductSku = mongoose.model("ProductSku", productSkuSchema);

export default ProductSku;
