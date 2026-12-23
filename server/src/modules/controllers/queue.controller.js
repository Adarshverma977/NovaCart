import {
  getImageCleanupQueueStats,
  getFailedImageCleanupJobs,
  retryFailedImageCleanupJob,
} from "../../infrastructure/queues/image-cleanup.producer.js";
import { sendSuccess } from "../../shared/utils/response.util.js";
import AppError from "../../shared/errors/AppError.js";

export const getImageCleanupQueueStatus = async (req, res) => {
  const stats = await getImageCleanupQueueStats();

  return sendSuccess(res, {
    message: "Image cleanup queue statistics retrieved successfully",
    data: {
      queue: "image-cleanup-queue",
      stats,
      timestamp: new Date().toISOString(),
    },
  });
};

export const getFailedImageCleanupJobsController = async (req, res) => {
  const page = Number(req.query.page ?? 1);
  const limit = Number(req.query.limit ?? 20);

  if (
    !Number.isInteger(page) ||
    !Number.isInteger(limit) ||
    page < 1 ||
    limit < 1 ||
    limit > 100
  ) {
    throw new AppError("Invalid pagination parameters", 400);
  }

  const result = await getFailedImageCleanupJobs({ page, limit });

  return sendSuccess(res, {
    message: "Failed image cleanup jobs retrieved successfully",
    data: result,
  });
};

export const retryFailedImageCleanupJobController = async (req, res) => {
  const { jobId } = req.params;

  const result = await retryFailedImageCleanupJob(jobId);

  if (!result) {
    throw new AppError("Image cleanup job not found", 404);
  }

  return sendSuccess(res, {
    message: "Image cleanup job retry requested successfully",
    data: result,
  });
};
