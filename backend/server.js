require("dotenv").config();

const http = require("http");
const { connectDatabase, disconnectDatabase } = require("./src/config/db");
const app = require("./src/app");
const { initSocket } = require("./src/socket");

const port = Number(process.env.PORT) || 5000;

const server = http.createServer(app);
const io = initSocket(server);
app.set("io", io);

async function startServer() {
  try {
    await connectDatabase();
  } catch (error) {
    console.error("[server] Cannot start without a valid database connection:", error.message);
    process.exit(1);
  }

  server.listen(port, () => {
    console.log(`[server] Backend listening on port ${port}`);
    console.log(`[server] API base URL: http://localhost:${port}/api`);
  });

  const shutdown = async (signal) => {
    console.log(`[server] Received ${signal}, shutting down gracefully...`);
    try {
      await new Promise((resolve, reject) => {
        io.close((err) => (err ? reject(err) : resolve()));
      });
      await disconnectDatabase();
      console.log("[server] Graceful shutdown complete");
      process.exit(0);
    } catch (error) {
      console.error("[server] Error during shutdown:", error.message);
      process.exit(1);
    }
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

startServer().catch((error) => {
  console.error("[server] Failed to start:", error.message);
  process.exit(1);
});
