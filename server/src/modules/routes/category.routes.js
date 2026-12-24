import { Router } from "express";
import {
  createCategoryController,
  getCategoriesController,
  getCategoryController,
  updateCategoryController,
  deleteCategoryController,
} from "../controllers/category.controller.js";
import {
  createCategorySchema,
  getCategoriesSchema,
  getCategorySchema,
  updateCategorySchema,
  deleteCategorySchema,
} from "../validations/category.validation.js";
import protect from "../../middlewares/auth.middleware.js";
import authorize from "../../middlewares/authorize.middleware.js";
import validate from "../../middlewares/validate.middleware.js";
import asyncHandler from "../../shared/utils/asyncHandler.js";

const router = Router();

router.get(
  "/",
  validate(getCategoriesSchema),
  asyncHandler(getCategoriesController),
);

router.get(
  "/:categoryId",
  validate(getCategorySchema),
  asyncHandler(getCategoryController),
);

router.use(protect, authorize("admin"));

router.post(
  "/",
  validate(createCategorySchema),
  asyncHandler(createCategoryController),
);

router.patch(
  "/:categoryId",
  validate(updateCategorySchema),
  asyncHandler(updateCategoryController),
);

router.delete(
  "/:categoryId",
  validate(deleteCategorySchema),
  asyncHandler(deleteCategoryController),
);

export default router;
