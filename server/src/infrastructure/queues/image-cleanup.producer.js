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
