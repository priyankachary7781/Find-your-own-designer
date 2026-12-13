const mongoose = require("mongoose");

mongoose.set("bufferCommands", false);

const sanitizeUri = (uri) => {
  if (!uri) return "";
  try {
    const url = new URL(uri);
    url.password = "***";
    return url.toString();
  } catch (error) {
    return "<invalid>";
  }
};

async function connectDatabase() {
  if (!process.env.MONGODB_URI) {
    const error = new Error("MONGODB_URI is not configured in environment variables");
    error.code = "MISSING_MONGODB_URI";
    throw error;
  }

  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
    });
    console.log(`[db] Connected to MongoDB: ${sanitizeUri(process.env.MONGODB_URI)}`);

    mongoose.connection.on("disconnected", () => {
      console.warn("[db] MongoDB disconnected");
    });

    mongoose.connection.on("error", (error) => {
      console.error("[db] MongoDB connection error:", error.message);
    });

    return true;
  } catch (error) {
    console.error("[db] MongoDB connection failed:", error.message);
    throw error;
  }
}

async function disconnectDatabase() {
  try {
    await mongoose.connection.close();
    console.log("[db] MongoDB connection closed");
  } catch (error) {
    console.error("[db] Error closing MongoDB connection:", error.message);
    throw error;
  }
}

module.exports = { connectDatabase, disconnectDatabase, mongoose };
