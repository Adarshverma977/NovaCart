import app from "./app.js";
import { env } from "./config/env.js";
import { connectDatabase } from "./database/index.js";
import mongoose from "mongoose";

let server;

const startServer = async () => {
  try {
    await connectDatabase();

    server = app.listen(env.PORT, () => {
      console.log(`NovaCart server running on port ${env.PORT}`);
      console.log(`Environment: ${env.NODE_ENV}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

const shutdownServer = async (signal) => {
  console.log(`${signal} received. Shutting down server...`);

  if (server) {
    server.close(async () => {
      await mongoose.disconnect();
      console.log("Server and database connections closed.");
      process.exit(0);
    });
  } else {
    await mongoose.disconnect();
    process.exit(0);
  }
};

process.on("SIGINT", () => shutdownServer("SIGINT"));
process.on("SIGTERM", () => shutdownServer("SIGTERM"));

startServer();
