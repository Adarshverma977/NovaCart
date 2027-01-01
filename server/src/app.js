import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { rateLimit } from "express-rate-limit";
import { env } from "./config/env.js";
import notFoundMiddleware from "./middlewares/not-found.middleware.js";
import errorMiddleware from "./middlewares/error.middleware.js";
import { API_PREFIX } from "./shared/constants/app.constants.js";
import apiRoutes from "./routes/index.js";
import requestLogger from "./middlewares/request-logger.middleware.js";
import paymentWebhookRoutes from "./modules/routes/payment-webhook.routes.js";

const app = express();

app.disable("x-powered-by");

app.use(helmet());

app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
  }),
);

app.use(
  `${API_PREFIX}/payments/webhook`,
  express.raw({
    type: "application/json",
    limit: "100kb",
  }),
  paymentWebhookRoutes,
);

app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: true, limit: "10kb" }));
app.use(cookieParser());
app.use(requestLogger);

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests. Please try again later.",
  },
});

app.use(API_PREFIX, apiLimiter);
app.use(API_PREFIX, apiRoutes);

app.use(notFoundMiddleware);
app.use(errorMiddleware);

export default app;
