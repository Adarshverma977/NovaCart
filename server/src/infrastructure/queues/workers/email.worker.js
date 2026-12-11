import { Worker } from "bullmq";
import { redisConnection } from "../redis.connection.js";
import logger from "../../logging/logger.js";

const processEmailJob = async (job) => {
  const { to, subject, template } = job.data;

  if (!to || !subject || !template) {
    throw new Error("Invalid email job payload");
  }

  logger.info("Email job processed in simulation mode", {
    jobId: job.id,
    template,
    attempt: job.attemptsMade + 1,
  });

  return {
    success: true,
    delivery: "simulated",
  };
};

export const emailWorker = new Worker("email-queue", processEmailJob, {
  connection: redisConnection,
  concurrency: 5,
});

emailWorker.on("completed", (job, result) => {
  logger.info("Email job completed", {
    jobId: job.id,
    result,
  });
});

emailWorker.on("failed", (job, error) => {
  logger.error("Email job failed", {
    jobId: job?.id,
    message: error.message,
  });
});

emailWorker.on("error", (error) => {
  logger.error("Email worker error", {
    message: error.message,
  });
});
