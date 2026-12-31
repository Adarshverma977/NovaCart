import {
  getSellerInventory,
  getAdminInventory,
  adjustStock,
  updateStockThreshold,
  getStockMovements,
} from "../services/inventory.service.js";
import { sendSuccess } from "../../shared/utils/response.util.js";

export const getSellerInventoryController = async (req, res) => {
  const result = await getSellerInventory(req.user._id, req.validated.query);

  return sendSuccess(res, {
    message: "Inventory retrieved successfully",
    data: result,
  });
};

export const getAdminInventoryController = async (req, res) => {
  const result = await getAdminInventory(req.validated.query);

  return sendSuccess(res, {
    message: "Inventory overview retrieved successfully",
    data: result,
  });
};

export const adjustStockController = async (req, res) => {
  const result = await adjustStock(
    req.validated.params.sku,
    req.user._id,
    req.user._id,
    req.validated.body,
  );

  return sendSuccess(res, {
    message: "Stock adjusted successfully",
    data: result,
  });
};

export const updateStockThresholdController = async (req, res) => {
  const result = await updateStockThreshold(
    req.validated.params.sku,
    req.user._id,
    req.validated.body.lowStockThreshold,
  );

  return sendSuccess(res, {
    message: "Stock threshold updated successfully",
    data: result,
  });
};

export const getStockMovementsController = async (req, res) => {
  const result = await getStockMovements(
    req.validated.params.sku,
    req.user._id,
    req.validated.query,
  );

  return sendSuccess(res, {
    message: "Stock movement history retrieved successfully",
    data: result,
  });
};
