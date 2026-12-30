import {
  createAddress,
  getAddresses,
  getAddressById,
  updateAddress,
  setDefaultAddress,
  deleteAddress,
} from "../services/address.service.js";
import { sendSuccess } from "../../shared/utils/response.util.js";

export const createAddressController = async (req, res) => {
  const address = await createAddress(req.user._id, req.validated.body);

  return sendSuccess(res, {
    statusCode: 201,
    message: "Address created successfully",
    data: address,
  });
};

export const getAddressesController = async (req, res) => {
  const addresses = await getAddresses(req.user._id);

  return sendSuccess(res, {
    message: "Addresses retrieved successfully",
    data: addresses,
  });
};

export const getAddressByIdController = async (req, res) => {
  const address = await getAddressById(
    req.user._id,
    req.validated.params.addressId,
  );

  return sendSuccess(res, {
    message: "Address retrieved successfully",
    data: address,
  });
};

export const updateAddressController = async (req, res) => {
  const address = await updateAddress(
    req.user._id,
    req.validated.params.addressId,
    req.validated.body,
  );

  return sendSuccess(res, {
    message: "Address updated successfully",
    data: address,
  });
};

export const setDefaultAddressController = async (req, res) => {
  const address = await setDefaultAddress(
    req.user._id,
    req.validated.params.addressId,
  );

  return sendSuccess(res, {
    message: "Default address updated successfully",
    data: address,
  });
};

export const deleteAddressController = async (req, res) => {
  await deleteAddress(req.user._id, req.validated.params.addressId);

  return sendSuccess(res, {
    message: "Address deleted successfully",
  });
};
