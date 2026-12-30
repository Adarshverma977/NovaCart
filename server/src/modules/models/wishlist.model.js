import mongoose from "mongoose";

const wishlistSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    products: {
      type: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product",
        },
      ],
      default: [],
      validate: {
        validator(products) {
          const productIds = products.map((product) => product.toString());

          return new Set(productIds).size === productIds.length;
        },
        message: "Duplicate products are not allowed in wishlist",
      },
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

wishlistSchema.index({ user: 1 }, { unique: true });

const Wishlist = mongoose.model("Wishlist", wishlistSchema);

export default Wishlist;
