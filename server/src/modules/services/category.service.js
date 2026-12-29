import mongoose from "mongoose";
import Category from "../models/category.model.js";
import Product from "../models/product.model.js";
import AppError from "../../shared/errors/AppError.js";

const createSlug = (value) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const validateParentCategory = async (parentId, currentCategoryId = null) => {
  if (!parentId) return null;

  if (!mongoose.isValidObjectId(parentId)) {
    throw new AppError("Invalid parent category ID", 400);
  }

  if (
    currentCategoryId &&
    parentId.toString() === currentCategoryId.toString()
  ) {
    throw new AppError("A category cannot be its own parent", 400);
  }

  const parent = await Category.findOne({
    _id: parentId,
    isActive: true,
  });

  if (!parent) {
    throw new AppError("Parent category not found or inactive", 404);
  }

  if (parent.parent) {
    throw new AppError("Only two category levels are supported", 400);
  }

  const parentHasParent = await Category.exists({
    _id: parent._id,
    parent: { $ne: null },
  });

  if (parentHasParent) {
    throw new AppError("Only root categories can have subcategories", 400);
  }

  return parent;
};

export const createCategory = async (categoryData) => {
  const { name, parent, ...otherData } = categoryData;
  const slug = createSlug(name);

  if (!slug) {
    throw new AppError("Invalid category name", 400);
  }

  await validateParentCategory(parent);

  try {
    return await Category.create({
      ...otherData,
      name,
      slug,
      parent: parent ?? null,
    });
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError("Category slug already exists", 409);
    }

    throw error;
  }
};

export const getCategories = async ({
  page = 1,
  limit = 20,
  parent,
  includeInactive = false,
} = {}) => {
  const filter = {};

  if (!includeInactive) {
    filter.isActive = true;
  }

  if (parent === "root") {
    filter.parent = null;
  } else if (parent) {
    if (!mongoose.isValidObjectId(parent)) {
      throw new AppError("Invalid parent category ID", 400);
    }

    filter.parent = parent;
  }

  const skip = (page - 1) * limit;

  const [categories, total] = await Promise.all([
    Category.find(filter)
      .sort({ sortOrder: 1, name: 1, _id: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Category.countDocuments(filter),
  ]);

  const totalPages = Math.ceil(total / limit);

  return {
    categories,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1 && total > 0,
    },
  };
};

export const getCategoryById = async (categoryId) => {
  const category = await Category.findById(categoryId).lean();

  if (!category) {
    throw new AppError("Category not found", 404);
  }

  return category;
};

export const updateCategory = async (categoryId, updateData) => {
  if (!mongoose.isValidObjectId(categoryId)) {
    throw new AppError("Invalid category ID", 400);
  }

  const category = await Category.findById(categoryId);

  if (!category) {
    throw new AppError("Category not found", 404);
  }

  if (updateData.parent !== undefined) {
    const newParent = await validateParentCategory(
      updateData.parent,
      categoryId,
    );

    if (!newParent) {
      const hasChildren = await Category.exists({
        parent: categoryId,
      });

      if (hasChildren) {
        throw new AppError(
          "A category with child categories cannot become a subcategory",
          409,
        );
      }
    }
  }

  const updatedFields = { ...updateData };

  if (updateData.name !== undefined) {
    updatedFields.slug = createSlug(updateData.name);

    if (!updatedFields.slug) {
      throw new AppError("Invalid category name", 400);
    }
  }

  if (updateData.isActive === false) {
    const activeChildExists = await Category.exists({
      parent: categoryId,
      isActive: true,
    });

    if (activeChildExists) {
      throw new AppError(
        "Deactivate child categories before deactivating this category",
        409,
      );
    }
  }

  try {
    const updatedCategory = await Category.findByIdAndUpdate(
      categoryId,
      { $set: updatedFields },
      {
        new: true,
        runValidators: true,
      },
    );

    if (!updatedCategory) {
      throw new AppError("Category not found", 404);
    }

    return updatedCategory;
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError("Category slug already exists", 409);
    }

    throw error;
  }
};

export const deleteCategory = async (categoryId) => {
  if (!mongoose.isValidObjectId(categoryId)) {
    throw new AppError("Invalid category ID", 400);
  }

  const category = await Category.findById(categoryId);

  if (!category) {
    throw new AppError("Category not found", 404);
  }

  const [childExists, productExists] = await Promise.all([
    Category.exists({ parent: categoryId }),
    Product.exists({
      $or: [{ category: categoryId }, { subcategory: categoryId }],
    }),
  ]);

  if (childExists || productExists) {
    throw new AppError(
      "Category cannot be deleted while it has child categories or products",
      409,
    );
  }

  await category.deleteOne();

  return true;
};
