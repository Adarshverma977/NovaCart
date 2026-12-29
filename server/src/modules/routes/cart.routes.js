import { Router } from "express";
import {
  getCartController,
  addCartItemController,
  updateCartItemController,
  removeCartItemController,
  clearCartController,
} from "../controllers/cart.controller.js";
import {
  addCartItemSchema,
  updateCartItemSchema,
  removeCartItemSchema,
} from "../validations/cart.validation.js";
import protect from "../../middlewares/auth.middleware.js";
import validate from "../../middlewares/validate.middleware.js";
import asyncHandler from "../../shared/utils/asyncHandler.js";

const router = Router();

router.use(protect);

router.get("/", asyncHandler(getCartController));

router.post(
  "/items",
  validate(addCartItemSchema),
  asyncHandler(addCartItemController),
);

router.patch(
  "/items",
  validate(updateCartItemSchema),
  asyncHandler(updateCartItemController),
);

router.delete(
  "/items",
  validate(removeCartItemSchema),
  asyncHandler(removeCartItemController),
);

router.delete("/", asyncHandler(clearCartController));

export default router;
