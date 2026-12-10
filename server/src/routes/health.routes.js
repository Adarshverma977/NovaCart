import { Router } from "express";
import { sendSuccess } from "../shared/utils/response.util.js";

const router = Router();

router.get("/health", (req, res) => {
  return sendSuccess(res, {
    message: "NovaCart API is running",
    data: {
      timestamp: new Date().toISOString(),
    },
  });
});

export default router;
