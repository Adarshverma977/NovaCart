import { Router } from "express";
import {
  getWishlistController,
  addWishlistProductController,
  removeWishlistProductController,
  clearWishlistController,
} from "../controllers/wishlist.controller.js";
import {
  addWishlistProductSchema,
  removeWishlistProductSchema,
} from "../validations/wishlist.validation.js";
import protect from "../../middlewares/auth.middleware.js";
import validate from "../../middlewares/validate.middleware.js";
import asyncHandler from "../../shared/utils/asyncHandler.js";

const router = Router();

router.use(protect);

router.get("/", asyncHandler(getWishlistController));

router.post(
  "/items",
  validate(addWishlistProductSchema),
  asyncHandler(addWishlistProductController),
);

router.delete(
  "/items",
  validate(removeWishlistProductSchema),
  asyncHandler(removeWishlistProductController),
);

router.delete("/", asyncHandler(clearWishlistController));

export default router;
