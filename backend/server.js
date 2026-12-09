require("dotenv").config();

const connectDatabase = require("./src/config/db");
const app = require("./src/app");

const port = Number(process.env.PORT) || 5000;

// Connect to the database in a non-blocking, wrapped try/catch so that
// missing or invalid DB credentials (DATABASE_URL / MONGODB_URI) never
// prevent the HTTP server from starting.
(async function startServer() {
  try {
    await connectDatabase();
  } catch (error) {
    console.error("Database connection failed; starting without a database:", error.message);
  }

  app.listen(port, () => {
    console.log(`Backend listening on port ${port}`);
    console.log(`API base URL: http://localhost:${port}/api`);
  });
})();
