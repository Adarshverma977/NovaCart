import mongoose from "mongoose";
import {
  getImageCleanupQueueStats,
  getFailedImageCleanupJobs,
  retryFailedImageCleanupJob,
  getFailedImageCleanupJobDetails,
} from "../../infrastructure/queues/image-cleanup.producer.js";
import { sendSuccess } from "../../shared/utils/response.util.js";
import AppError from "../../shared/errors/AppError.js";
import logger from "../../infrastructure/logging/logger.js";
import {
  createQueueAuditRecord,
  getQueueAuditHistory,
} from "../services/queue-audit.service.js";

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
  const adminId = req.user._id;
  const requestedAt = new Date();

  let fileId = null;
  let retryResult = "failed";
  let errorMessage = null;

  try {
    const result = await retryFailedImageCleanupJob(jobId);

    if (!result) {
      throw new AppError("Image cleanup job not found", 404);
    }

    fileId = result.fileId;
    retryResult = "success";

    logger.info("Admin requested image cleanup job retry", {
      adminId: adminId.toString(),
      jobId,
      fileId,
      result: retryResult,
    });

    return sendSuccess(res, {
      message: "Image cleanup job retry requested successfully",
      data: {
        ...result,
        requestedBy: adminId.toString(),
        requestedAt: requestedAt.toISOString(),
      },
    });
  } catch (error) {
    errorMessage = error.message;

    logger.error("Admin image cleanup retry request failed", {
      adminId: adminId.toString(),
      jobId,
      message: errorMessage,
    });

    throw error;
  } finally {
    try {
      await createQueueAuditRecord({
        admin: adminId,
        queueName: "image-cleanup-queue",
        jobId,
        fileId: fileId ?? "unknown",
        action: "retry",
        status: retryResult,
        requestedAt,
        errorMessage,
      });
    } catch (auditError) {
      logger.error("Persistent queue audit logging failed", {
        adminId: adminId.toString(),
        jobId,
        message: auditError.message,
      });
    }
  }
};

export const getFailedImageCleanupJobDetailsController = async (req, res) => {
  const result = await getFailedImageCleanupJobDetails(req.params.jobId);

  if (!result) {
    throw new AppError("Failed image cleanup job not found", 404);
  }

  return sendSuccess(res, {
    message: "Failed image cleanup job details retrieved successfully",
    data: result,
  });
};

export const getQueueAuditHistoryController = async (req, res) => {
  const { page: pageQuery, limit: limitQuery, jobId, admin } = req.query;

  if (
    (pageQuery !== undefined && typeof pageQuery !== "string") ||
    (limitQuery !== undefined && typeof limitQuery !== "string") ||
    (jobId !== undefined && typeof jobId !== "string") ||
    (admin !== undefined && typeof admin !== "string")
  ) {
    throw new AppError("Invalid audit history query parameters", 400);
  }

  const page = Number(pageQuery ?? 1);
  const limit = Number(limitQuery ?? 20);

  if (
    !Number.isSafeInteger(page) ||
    !Number.isSafeInteger(limit) ||
    page < 1 ||
    limit < 1 ||
    limit > 100
  ) {
    throw new AppError("Invalid pagination parameters", 400);
  }

  const normalizedJobId = jobId?.trim();
  const normalizedAdmin = admin?.trim();

  if (
    (jobId !== undefined && !normalizedJobId) ||
    (admin !== undefined && !normalizedAdmin)
  ) {
    throw new AppError("Invalid audit history filters", 400);
  }

  if (normalizedAdmin && !mongoose.isValidObjectId(normalizedAdmin)) {
    throw new AppError("Invalid admin ID", 400);
  }

  const result = await getQueueAuditHistory({
    page,
    limit,
    jobId: normalizedJobId,
    admin: normalizedAdmin,
  });

  return sendSuccess(res, {
    message: "Queue audit history retrieved successfully",
    data: result,
  });
};
