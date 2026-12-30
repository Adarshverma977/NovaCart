import { Router } from "express";
import healthRoutes from "./health.routes.js";
import authRoutes from "../modules/routes/auth.routes.js";
import queueRoutes from "../modules/routes/queue.routes.js";
import productRoutes from "../modules/routes/product.routes.js";
import categoryRoutes from "../modules/routes/category.routes.js";
import cartRoutes from "../modules/routes/cart.routes.js";
import wishlistRoutes from "../modules/routes/wishlist.routes.js";

const router = Router();

router.use(healthRoutes);
router.use("/auth", authRoutes);
router.use("/admin/queues", queueRoutes);
router.use("/products", productRoutes);
router.use("/categories", categoryRoutes);
router.use("/cart", cartRoutes);
router.use("/wishlist", wishlistRoutes);

export default router;
