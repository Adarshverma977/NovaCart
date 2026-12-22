import { Worker } from "bullmq";
import { redisConnection } from "../redis.connection.js";
import { deleteImageDirect } from "../../storage/imagekit.service.js";
import logger from "../../logging/logger.js";

const processImageCleanupJob = async (job) => {
  const { fileId } = job.data;

  if (!fileId) {
    throw new Error("ImageKit file ID is required");
  }

  await deleteImageDirect(fileId);

  logger.info("ImageKit cleanup job processed successfully", {
    jobId: job.id,
    fileId,
    attempt: job.attemptsMade + 1,
  });

  return {
    success: true,
    fileId,
  };
};

export const imageCleanupWorker = new Worker(
  "image-cleanup-queue",
  processImageCleanupJob,
  {
    connection: redisConnection,
    concurrency: 3,
  },
);

imageCleanupWorker.on("completed", (job, result) => {
  logger.info("Image cleanup job completed", {
    jobId: job.id,
    fileId: result.fileId,
  });
});

imageCleanupWorker.on("failed", (job, error) => {
  logger.error("ImageKit cleanup job failed", {
    jobId: job?.id,
    fileId: job?.data?.fileId,
    message: error.message,
    attempt: job?.attemptsMade,
  });
});

imageCleanupWorker.on("stalled", (jobId) => {
  logger.warn("Image cleanup job stalled", {
    jobId,
  });
});

imageCleanupWorker.on("error", (error) => {
  logger.error("ImageKit cleanup worker error", {
    message: error.message,
  });
});
