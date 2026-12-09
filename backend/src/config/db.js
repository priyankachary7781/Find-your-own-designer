const mongoose = require("mongoose");

mongoose.set("bufferCommands", false);

async function connectDatabase() {
  if (!process.env.MONGODB_URI) {
    console.warn("MONGODB_URI is not configured; starting without a database");
    return false;
  }

  try {
    await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
    console.log("Connected to MongoDB");
    return true;
  } catch (error) {
    console.error("MongoDB connection failed; starting without a database:", error.message);
    return false;
  }
}

module.exports = connectDatabase;