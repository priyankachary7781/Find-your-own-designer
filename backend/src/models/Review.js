const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema(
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
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "OrderRequest",
      required: true,
      unique: true,
    },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, trim: true, maxlength: 2000, default: "" },
    finishedImages: [{ type: mongoose.Schema.Types.Mixed, default: "" }],
  },
  { timestamps: true }
);

reviewSchema.post("save", async function updateTailorRating(review) {
  const TailorProfile = mongoose.model("TailorProfile");
  const [aggregate] = await mongoose.model("Review").aggregate([
    { $match: { tailor: review.tailor } },
    {
      $group: {
        _id: "$tailor",
        rating: { $avg: "$rating" },
        reviewCount: { $sum: 1 },
      },
    },
  ]);

  if (aggregate) {
    await TailorProfile.updateOne(
      { user: review.tailor },
      {
        $set: {
          rating: Math.round(aggregate.rating * 10) / 10,
          reviewCount: aggregate.reviewCount,
        },
      }
    );
  }
});

module.exports = mongoose.model("Review", reviewSchema);