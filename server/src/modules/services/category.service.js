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
  if (!parentId) return;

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
};

export const createCategory = async (categoryData) => {
  const { name, parent, ...otherData } = categoryData;
  const slug = createSlug(name);

  if (!slug) {
    throw new AppError("Invalid category name", 400);
  }

  await validateParentCategory(parent);

  const existingCategory = await Category.findOne({ slug });

  if (existingCategory) {
    throw new AppError("Category name already exists", 409);
  }

  try {
    return await Category.create({
      ...otherData,
      name,
      slug,
      parent: parent ?? null,
    });
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError("Category name already exists", 409);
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
    filter.parent = parent;
  }

  const skip = (page - 1) * limit;

  const [categories, total] = await Promise.all([
    Category.find(filter)
      .sort({ sortOrder: 1, name: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Category.countDocuments(filter),
  ]);

  return {
    categories,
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

export const getCategoryById = async (categoryId) => {
  const category = await Category.findById(categoryId).lean();

  if (!category) {
    throw new AppError("Category not found", 404);
  }

  return category;
};

export const updateCategory = async (categoryId, updateData) => {
  const category = await Category.findById(categoryId);

  if (!category) {
    throw new AppError("Category not found", 404);
  }

  if (updateData.parent !== undefined) {
    await validateParentCategory(updateData.parent, categoryId);
  }

  const updatedFields = { ...updateData };

  if (updateData.name !== undefined) {
    updatedFields.slug = createSlug(updateData.name);

    if (!updatedFields.slug) {
      throw new AppError("Invalid category name", 400);
    }

    const existingCategory = await Category.findOne({
      slug: updatedFields.slug,
      _id: { $ne: categoryId },
    });

    if (existingCategory) {
      throw new AppError("Category name already exists", 409);
    }
  }

  try {
    const updatedCategory = await Category.findByIdAndUpdate(
      categoryId,
      { $set: updatedFields },
      { new: true, runValidators: true },
    );

    return updatedCategory;
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError("Category name already exists", 409);
    }

    throw error;
  }
};

export const deleteCategory = async (categoryId) => {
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
