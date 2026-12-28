import mongoose from "mongoose";

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: null,
    },
    image: {
      url: {
        type: String,
        default: null,
      },
      fileId: {
        type: String,
        default: null,
      },
    },
    parent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    sortOrder: {
      type: Number,
      default: 0,
      min: 0,
      validate: Number.isSafeInteger,
    },
    seo: {
      title: {
        type: String,
        trim: true,
        maxlength: 70,
        default: null,
      },
      description: {
        type: String,
        trim: true,
        maxlength: 160,
        default: null,
      },
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

categorySchema.index({ slug: 1 }, { unique: true });

categorySchema.index({
  parent: 1,
  isActive: 1,
  sortOrder: 1,
  name: 1,
});

categorySchema.index({
  isActive: 1,
  sortOrder: 1,
  name: 1,
});

const Category = mongoose.model("Category", categorySchema);

export default Category;
