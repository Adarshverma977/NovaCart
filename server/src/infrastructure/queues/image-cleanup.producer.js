import { imageCleanupQueue } from "./queue.js";
import { randomUUID } from "node:crypto";
import logger from "../logging/logger.js";

export const addImageCleanupJob = async (fileId) => {
  if (!fileId) {
    throw new Error("ImageKit file ID is required");
  }

  try {
    const job = await imageCleanupQueue.add(
      "delete-image",
      { fileId },
      {
        jobId: `image-cleanup-${randomUUID()}`,
      },
    );

    logger.info("Image cleanup job scheduled successfully", {
      jobId: job.id,
      fileId,
    });

    return job;
  } catch (error) {
    logger.error("Failed to schedule image cleanup job", {
      fileId,
      message: error.message,
    });

    throw error;
  }
};

export const getImageCleanupQueueStats = async () => {
  try {
    const [waiting, active, completed, failed, delayed] = await Promise.all([
      imageCleanupQueue.getWaitingCount(),
      imageCleanupQueue.getActiveCount(),
      imageCleanupQueue.getCompletedCount(),
      imageCleanupQueue.getFailedCount(),
      imageCleanupQueue.getDelayedCount(),
    ]);

    const stats = {
      waiting,
      active,
      completed,
      failed,
      delayed,
      total: waiting + active + completed + failed + delayed,
    };

    logger.info("Image cleanup queue statistics retrieved", stats);

    return stats;
  } catch (error) {
    logger.error("Failed to retrieve image cleanup queue statistics", {
      message: error.message,
    });

    throw error;
  }
};

export const getFailedImageCleanupJobs = async ({
  page = 1,
  limit = 20,
} = {}) => {
  if (
    !Number.isInteger(page) ||
    !Number.isInteger(limit) ||
    page < 1 ||
    limit < 1 ||
    limit > 100
  ) {
    throw new Error("Invalid pagination parameters");
  }

  try {
    const start = (page - 1) * limit;
    const end = start + limit - 1;

    const [jobs, total] = await Promise.all([
      imageCleanupQueue.getFailed(start, end),
      imageCleanupQueue.getFailedCount(),
    ]);

    return {
      jobs: jobs.map((job) => ({
        jobId: job.id,
        fileId: job.data.fileId,
        failureReason: job.failedReason,
        attemptsMade: job.attemptsMade,
        retryHistory: job.data.retryHistory ?? [],
        timestamp: job.timestamp,
        failedAt: job.finishedOn
          ? new Date(job.finishedOn).toISOString()
          : null,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  } catch (error) {
    logger.error("Failed to retrieve failed image cleanup jobs", {
      message: error.message,
      page,
      limit,
    });

    throw error;
  }
};

export const retryFailedImageCleanupJob = async (jobId) => {
  if (!jobId || typeof jobId !== "string") {
    throw new Error("Valid cleanup job ID is required");
  }

  try {
    const job = await imageCleanupQueue.getJob(jobId);

    if (!job) return null;

    const state = await job.getState();

    if (state !== "failed") {
      throw new Error("Only failed image cleanup jobs can be retried");
    }

    await job.retry("failed");

    logger.info("Image cleanup job retry requested", {
      jobId,
      fileId: job.data.fileId,
    });

    return {
      jobId,
      fileId: job.data.fileId,
      status: "retry_requested",
    };
  } catch (error) {
    logger.error("Failed to retry image cleanup job", {
      jobId,
      message: error.message,
    });

    throw error;
  }
};

export const getFailedImageCleanupJobDetails = async (jobId) => {
  if (!jobId || typeof jobId !== "string") {
    throw new Error("Valid cleanup job ID is required");
  }

  try {
    const job = await imageCleanupQueue.getJob(jobId);

    if (!job) return null;

    const state = await job.getState();

    if (state !== "failed") return null;

    return {
      jobId: job.id,
      queue: "image-cleanup-queue",
      fileId: job.data.fileId,
      status: state,
      failureReason: job.failedReason,
      attemptsMade: job.attemptsMade,
      maximumAttempts: job.opts.attempts ?? 1,
      retryHistory: job.data.retryHistory ?? [],
      timestamp: job.timestamp,
      processedAt: job.processedOn
        ? new Date(job.processedOn).toISOString()
        : null,
      failedAt: job.finishedOn ? new Date(job.finishedOn).toISOString() : null,
    };
  } catch (error) {
    logger.error("Failed to retrieve image cleanup job details", {
      jobId,
      message: error.message,
    });

    throw error;
  }
};
