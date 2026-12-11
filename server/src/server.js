import app from "./app.js";
import { env } from "./config/env.js";
import { connectDatabase } from "./database/index.js";
import mongoose from "mongoose";
import logger from "./infrastructure/logging/logger.js";
import { connectRedis, disconnectRedis } from "./infrastructure/cache/redis.js";

let server;
let isShuttingDown = false;

const startServer = async () => {
  try {
    await connectDatabase();
    await connectRedis();

    server = app.listen(env.PORT, () => {
      logger.info("NovaCart server started", {
        port: env.PORT,
        environment: env.NODE_ENV,
      });
    });

    server.on("error", (error) => {
      logger.error("HTTP server error", {
        message: error.message,
        stack: error.stack,
      });

      process.exit(1);
    });
  } catch (error) {
    logger.error("Server startup failed", {
      message: error.message,
      stack: error.stack,
    });

    try {
      await disconnectRedis();
      await mongoose.disconnect();
    } catch (shutdownError) {
      logger.error("Startup cleanup failed", {
        message: shutdownError.message,
      });
    }

    process.exit(1);
  }
};

const shutdownServer = async (signal) => {
  if (isShuttingDown) return;

  isShuttingDown = true;

  logger.info(`${signal} received. Shutting down server...`);

  try {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((error) => {
          if (error) reject(error);
          else resolve();
        });
      });

      logger.info("HTTP server closed");
    }

    await disconnectRedis();
    await mongoose.disconnect();

    logger.info("Redis connection closed");
    logger.info("MongoDB connection closed");
    logger.info("Server shutdown completed");

    process.exit(0);
  } catch (error) {
    logger.error("Server shutdown failed", {
      message: error.message,
      stack: error.stack,
    });

    process.exit(1);
  }
};

process.on("SIGINT", () => shutdownServer("SIGINT"));
process.on("SIGTERM", () => shutdownServer("SIGTERM"));

startServer();
