import { Router } from "express";
import {
  getImageCleanupQueueStatus,
  getFailedImageCleanupJobsController,
  retryFailedImageCleanupJobController,
  getFailedImageCleanupJobDetailsController,
  getQueueAuditHistoryController,
} from "../controllers/queue.controller.js";
import protect from "../../middlewares/auth.middleware.js";
import authorize from "../../middlewares/authorize.middleware.js";
import asyncHandler from "../../shared/utils/asyncHandler.js";

const router = Router();

router.use(protect, authorize("admin"));

router.get("/image-cleanup", asyncHandler(getImageCleanupQueueStatus));

router.get(
  "/image-cleanup/failed",
  asyncHandler(getFailedImageCleanupJobsController),
);

router.get(
  "/image-cleanup/failed/:jobId",
  asyncHandler(getFailedImageCleanupJobDetailsController),
);

router.post(
  "/image-cleanup/failed/:jobId/retry",
  asyncHandler(retryFailedImageCleanupJobController),
);

router.get("/audit-history", asyncHandler(getQueueAuditHistoryController));

export default router;
