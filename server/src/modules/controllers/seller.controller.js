import {
  createSellerProfile,
  getMySellerProfile,
  updateSellerProfile,
  getPublicSellerProfile,
  getSellerApplications,
  reviewSellerApplication,
  suspendSeller,
} from "../services/seller.service.js";
import { sendSuccess } from "../../shared/utils/response.util.js";

export const createSellerController = async (req, res) => {
  const seller = await createSellerProfile(req.user._id, req.validated.body);

  return sendSuccess(res, {
    statusCode: 201,
    message: "Seller application submitted successfully",
    data: seller,
  });
};

export const getMySellerController = async (req, res) => {
  const seller = await getMySellerProfile(req.user._id);

  return sendSuccess(res, {
    message: "Seller profile retrieved successfully",
    data: seller,
  });
};

export const updateSellerController = async (req, res) => {
  const seller = await updateSellerProfile(req.user._id, req.validated.body);

  return sendSuccess(res, {
    message: "Seller profile updated successfully",
    data: seller,
  });
};

export const getPublicSellerController = async (req, res) => {
  const seller = await getPublicSellerProfile(req.validated.params.slug);

  return sendSuccess(res, {
    message: "Store retrieved successfully",
    data: seller,
  });
};

export const getSellerApplicationsController = async (req, res) => {
  const result = await getSellerApplications(req.validated.query);

  return sendSuccess(res, {
    message: "Seller applications retrieved successfully",
    data: result.sellers,
    meta: result.pagination,
  });
};

export const reviewSellerController = async (req, res) => {
  const seller = await reviewSellerApplication(
    req.user._id,
    req.validated.params.sellerId,
    req.validated.body.status,
    req.validated.body.rejectionReason,
  );

  return sendSuccess(res, {
    message: "Seller application reviewed successfully",
    data: seller,
  });
};

export const suspendSellerController = async (req, res) => {
  const seller = await suspendSeller(
    req.validated.params.sellerId,
    req.validated.body.reason,
  );

  return sendSuccess(res, {
    message: "Seller suspended successfully",
    data: seller,
  });
};
