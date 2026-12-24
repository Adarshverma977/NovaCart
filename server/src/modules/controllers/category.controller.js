import {
  createCategory,
  getCategories,
  getCategoryById,
  updateCategory,
  deleteCategory,
} from "../services/category.service.js";
import { sendSuccess } from "../../shared/utils/response.util.js";

export const createCategoryController = async (req, res) => {
  const category = await createCategory(req.validated.body);

  return sendSuccess(res, {
    statusCode: 201,
    message: "Category created successfully",
    data: category,
  });
};

export const getCategoriesController = async (req, res) => {
  const result = await getCategories(req.validated.query);

  return sendSuccess(res, {
    message: "Categories retrieved successfully",
    data: result.categories,
    meta: result.pagination,
  });
};

export const getCategoryController = async (req, res) => {
  const category = await getCategoryById(req.validated.params.categoryId);

  return sendSuccess(res, {
    message: "Category retrieved successfully",
    data: category,
  });
};

export const updateCategoryController = async (req, res) => {
  const category = await updateCategory(
    req.validated.params.categoryId,
    req.validated.body,
  );

  return sendSuccess(res, {
    message: "Category updated successfully",
    data: category,
  });
};

export const deleteCategoryController = async (req, res) => {
  await deleteCategory(req.validated.params.categoryId);

  return sendSuccess(res, {
    message: "Category deleted successfully",
  });
};
