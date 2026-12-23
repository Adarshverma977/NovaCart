import { Router } from "express";
import {
  getImageCleanupQueueStatus,
  getFailedImageCleanupJobsController,
  retryFailedImageCleanupJobController,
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

router.post(
  "/image-cleanup/failed/:jobId/retry",
  asyncHandler(retryFailedImageCleanupJobController),
);

export default router;
