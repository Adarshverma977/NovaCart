import { Router } from "express";
import {
  createAddressController,
  getAddressesController,
  getAddressByIdController,
  updateAddressController,
  setDefaultAddressController,
  deleteAddressController,
} from "../controllers/address.controller.js";
import {
  createAddressSchema,
  updateAddressSchema,
  getAddressSchema,
  deleteAddressSchema,
  setDefaultAddressSchema,
} from "../validations/address.validation.js";
import protect from "../../middlewares/auth.middleware.js";
import validate from "../../middlewares/validate.middleware.js";
import asyncHandler from "../../shared/utils/asyncHandler.js";

const router = Router();

router.use(protect);

router
  .route("/")
  .post(validate(createAddressSchema), asyncHandler(createAddressController))
  .get(asyncHandler(getAddressesController));

router.patch(
  "/:addressId/default",
  validate(setDefaultAddressSchema),
  asyncHandler(setDefaultAddressController),
);

router
  .route("/:addressId")
  .get(validate(getAddressSchema), asyncHandler(getAddressByIdController))
  .patch(validate(updateAddressSchema), asyncHandler(updateAddressController))
  .delete(validate(deleteAddressSchema), asyncHandler(deleteAddressController));

export default router;
