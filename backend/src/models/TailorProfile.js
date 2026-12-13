const mongoose = require("mongoose");

const priceRangeSchema = new mongoose.Schema(
  {
    min: { type: Number, min: 0 },
    max: { type: Number, min: 0 },
  },
  { _id: false }
);

const geoPointSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["Point"], required: true },
    coordinates: {
      type: [Number],
      required: true,
      validate: {
        validator: (coordinates) =>
          coordinates.length === 2 &&
          coordinates[0] >= -180 &&
          coordinates[0] <= 180 &&
          coordinates[1] >= -90 &&
          coordinates[1] <= 90,
        message: "Coordinates must be [longitude, latitude]",
      },
    },
  },
  { _id: false }
);

const tailorProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    businessName: { type: String, trim: true, maxlength: 120, default: "" },
    bio: { type: String, trim: true, maxlength: 2000, default: "" },
    specialization: [{ type: String, trim: true, maxlength: 60 }],
    serviceTypes: [{ type: String, trim: true, maxlength: 60 }],
    location: { type: String, trim: true, maxlength: 200, default: "" },
    coordinates: { type: geoPointSchema, default: undefined },
    startingPrice: { type: Number, min: 0, default: 0 },
    priceRange: { type: priceRangeSchema, default: () => ({}) },
    portfolioImages: [{ type: mongoose.Schema.Types.Mixed, default: "" }],
    rating: { type: Number, min: 0, max: 5, default: 0 },
    reviewCount: { type: Number, min: 0, default: 0 },
    verificationStatus: {
      type: String,
      enum: ["PENDING", "VERIFIED"],
      default: "PENDING",
    },
    blockedDates: [{ type: Date }],
    maxDailyOrders: { type: Number, min: 1, default: 4 },
  },
  { timestamps: true }
);

tailorProfileSchema.index({ coordinates: "2dsphere" });

module.exports = mongoose.model("TailorProfile", tailorProfileSchema);