const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    passwordHash: { type: String, required: true, select: false },
    phone: { type: String, trim: true, maxlength: 30, default: "" },
    location: { type: String, trim: true, maxlength: 200, default: "" },
    bio: { type: String, trim: true, maxlength: 2000, default: "" },
    role: {
      type: String,
      enum: ["CUSTOMER", "TAILOR"],
      required: true,
      default: "CUSTOMER",
    },
    isActive: { type: Boolean, default: true },
    profileImage: { type: mongoose.Schema.Types.Mixed, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);