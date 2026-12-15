const mongoose = require("mongoose");

const tailorResponseSchema = new mongoose.Schema(
  {
    message: { type: String, trim: true, maxlength: 2000, default: "" },
    quotedPrice: { type: Number, min: 0 },
    estimatedDeliveryDate: { type: Date },
    respondedAt: { type: Date },
  },
  { _id: false }
);

const orderRequestSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    tailor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    dressType: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, trim: true, maxlength: 5000, default: "" },
    fabricDetails: { type: String, trim: true, maxlength: 1000, default: "" },
    fabricProvided: { type: Boolean, default: false },
    referenceImages: [{ type: mongoose.Schema.Types.Mixed, default: "" }],
    budget: { type: Number, min: 0 },
    measurements: { type: String, trim: true, maxlength: 5000, default: "" },
    targetDeliveryDate: { type: Date, required: true },
    trialDate: { type: Date },
    status: {
      type: String,
      enum: [
        "PENDING",
        "ACCEPTED",
        "REJECTED",
        "IN_PROGRESS",
        "TRIAL_DONE",
        "READY_FOR_DELIVERY",
        "COMPLETED",
      ],
      default: "PENDING",
    },
    tailorResponse: { type: tailorResponseSchema, default: () => ({}) },
  },
  { timestamps: true }
);

orderRequestSchema.index({ customer: 1, createdAt: -1 });
orderRequestSchema.index({ tailor: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model("OrderRequest", orderRequestSchema);