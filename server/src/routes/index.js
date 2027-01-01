import { Router } from "express";
import healthRoutes from "./health.routes.js";
import authRoutes from "../modules/routes/auth.routes.js";
import queueRoutes from "../modules/routes/queue.routes.js";
import productRoutes from "../modules/routes/product.routes.js";
import categoryRoutes from "../modules/routes/category.routes.js";
import cartRoutes from "../modules/routes/cart.routes.js";
import wishlistRoutes from "../modules/routes/wishlist.routes.js";
import addressRoutes from "../modules/routes/address.routes.js";
import sellerRoutes from "../modules/routes/seller.routes.js";
import inventoryRoutes from "../modules/routes/inventory.routes.js";
import couponRoutes from "../modules/routes/coupon.routes.js";
import orderRoutes from "../modules/routes/order.routes.js";
import paymentRoutes from "../modules/routes/payment.routes.js";

const router = Router();

router.use(healthRoutes);
router.use("/auth", authRoutes);
router.use("/admin/queues", queueRoutes);
router.use("/products", productRoutes);
router.use("/categories", categoryRoutes);
router.use("/cart", cartRoutes);
router.use("/wishlist", wishlistRoutes);
router.use("/addresses", addressRoutes);
router.use("/sellers", sellerRoutes);
router.use("/inventory", inventoryRoutes);
router.use("/coupons", couponRoutes);
router.use("/orders", orderRoutes);
router.use("/payments", paymentRoutes);

export default router;
