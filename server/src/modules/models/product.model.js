import mongoose from "mongoose";

const productImageSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      required: true,
    },
    fileId: {
      type: String,
      required: true,
    },
    isPrimary: {
      type: Boolean,
      default: false,
    },
  },
  {
    _id: false,
  },
);

const productVariantSchema = new mongoose.Schema(
  {
    sku: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      minlength: 2,
      maxlength: 60,
    },
    attributes: {
      type: Map,
      of: String,
      default: {},
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    compareAtPrice: {
      type: Number,
      default: null,
      min: 0,
      validate: {
        validator(value) {
          return value === null || value >= this.price;
        },
        message: "Compare-at price must be greater than or equal to price",
      },
    },
    stock: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      validate: Number.isSafeInteger,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  },
);

const productSchema = new mongoose.Schema(
  {
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 150,
    },
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 10000,
    },
    brand: {
      type: String,
      trim: true,
      maxlength: 100,
      default: null,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },
    subcategory: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      default: null,
    },
    images: {
      type: [productImageSchema],
      default: [],
      validate: [
        {
          validator: (images) => images.length <= 10,
          message: "A product can have a maximum of 10 images",
        },
        {
          validator: (images) =>
            images.filter((image) => image.isPrimary).length <= 1,
          message: "Only one primary image is allowed",
        },
        {
          validator: (images) => {
            const fileIds = images.map((image) => image.fileId);
            return new Set(fileIds).size === fileIds.length;
          },
          message: "Duplicate product image file IDs are not allowed",
        },
      ],
    },
    variants: {
      type: [productVariantSchema],
      required: true,
      validate: [
        {
          validator: (variants) => variants.length > 0,
          message: "At least one product variant is required",
        },
        {
          validator: (variants) => {
            const skus = variants.map((variant) => variant.sku.toUpperCase());
            return new Set(skus).size === skus.length;
          },
          message: "Duplicate variant SKUs are not allowed",
        },
      ],
    },
    tags: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: ["draft", "pending_review", "active", "rejected", "archived"],
      default: "draft",
      index: true,
    },
    rejectionReason: {
      type: String,
      default: null,
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    reviewCount: {
      type: Number,
      default: 0,
      min: 0,
      validate: Number.isSafeInteger,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

productSchema.index({ seller: 1, slug: 1 }, { unique: true });

productSchema.index({
  category: 1,
  status: 1,
  createdAt: -1,
});

productSchema.index({
  status: 1,
  createdAt: -1,
});

productSchema.index({
  name: "text",
  description: "text",
  brand: "text",
  tags: "text",
});

const Product = mongoose.model("Product", productSchema);

export default Product;
