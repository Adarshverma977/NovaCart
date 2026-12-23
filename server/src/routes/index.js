import { Router } from "express";
import healthRoutes from "./health.routes.js";
import authRoutes from "../modules/routes/auth.routes.js";
import queueRoutes from "../modules/routes/queue.routes.js";

const router = Router();

router.use(healthRoutes);
router.use("/auth", authRoutes);
router.use("/admin/queues", queueRoutes);

export default router;
