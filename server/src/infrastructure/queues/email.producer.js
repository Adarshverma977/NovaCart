import { emailQueue } from "./queue.js";

export const addEmailJob = async (emailData) => {
  const job = await emailQueue.add("send-email", emailData);

  return {
    jobId: job.id,
    name: job.name,
  };
};
