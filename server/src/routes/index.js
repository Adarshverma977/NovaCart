import { Router } from "express";
import healthRoutes from "./health.routes.js";
import authRoutes from "../modules/routes/auth.routes.js";

const router = Router();

router.use(healthRoutes);
router.use("/auth", authRoutes);

export default router;
