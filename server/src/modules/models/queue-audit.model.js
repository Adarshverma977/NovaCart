import mongoose from "mongoose";

const queueAuditSchema = new mongoose.Schema(
  {
    admin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    queueName: {
      type: String,
      required: true,
      index: true,
    },
    jobId: {
      type: String,
      required: true,
    },
    fileId: {
      type: String,
      required: true,
    },
    action: {
      type: String,
      enum: ["retry"],
      required: true,
    },
    status: {
      type: String,
      enum: ["success", "failed"],
      required: true,
    },
    requestedAt: {
      type: Date,
      required: true,
    },
    errorMessage: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

queueAuditSchema.index({ createdAt: -1, _id: -1 });

queueAuditSchema.index({
  admin: 1,
  createdAt: -1,
  _id: -1,
});

queueAuditSchema.index({
  jobId: 1,
  createdAt: -1,
  _id: -1,
});

const QueueAudit = mongoose.model("QueueAudit", queueAuditSchema);

export default QueueAudit;
