import QueueAudit from "../models/queue-audit.model.js";
import logger from "../../infrastructure/logging/logger.js";

export const createQueueAuditRecord = async ({
  admin,
  queueName,
  jobId,
  fileId,
  action,
  status,
  requestedAt,
  errorMessage = null,
}) => {
  try {
    const auditRecord = await QueueAudit.create({
      admin,
      queueName,
      jobId,
      fileId,
      action,
      status,
      requestedAt,
      errorMessage,
    });

    logger.info("Queue audit record created successfully", {
      auditId: auditRecord._id.toString(),
      admin: admin.toString(),
      jobId,
      action,
      status,
    });

    return auditRecord;
  } catch (error) {
    logger.error("Failed to create queue audit record", {
      jobId,
      action,
      status,
      message: error.message,
    });

    throw error;
  }
};

export const getQueueAuditHistory = async ({
  page = 1,
  limit = 20,
  jobId,
  admin,
} = {}) => {
  if (
    !Number.isSafeInteger(page) ||
    !Number.isSafeInteger(limit) ||
    page < 1 ||
    limit < 1 ||
    limit > 100
  ) {
    throw new Error("Invalid pagination parameters");
  }

  if (
    (jobId !== undefined && (typeof jobId !== "string" || !jobId.trim())) ||
    (admin !== undefined && (typeof admin !== "string" || !admin.trim()))
  ) {
    throw new Error("Invalid audit history filters");
  }

  const filter = {};

  if (jobId) filter.jobId = jobId.trim();
  if (admin) filter.admin = admin.trim();

  const skip = (page - 1) * limit;

  const [records, total] = await Promise.all([
    QueueAudit.find(filter)
      .populate("admin", "name email")
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    QueueAudit.countDocuments(filter),
  ]);

  const totalPages = Math.ceil(total / limit);

  return {
    records,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1 && total > 0,
    },
  };
};
