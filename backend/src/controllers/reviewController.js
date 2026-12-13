const mongoose = require("mongoose");
const OrderRequest = require("../models/OrderRequest");
const Review = require("../models/Review");
const User = require("../models/User");
const { toImageUrl, normalizeImageArray } = require("../utils/imageAsset");

async function createReview(req, res, next) {
  try {
    if (req.user.role !== "CUSTOMER") {
      return res.status(403).json({ message: "Only customers can submit reviews" });
    }
    const { orderId, rating, comment = "", finishedImages = [] } = req.body;

    const stars = Number(rating);
    if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
      return res.status(400).json({ message: "Rating must be an integer from 1 to 5" });
    }
    if (!Array.isArray(finishedImages) || finishedImages.length > 8) {
      return res.status(400).json({ message: "Provide no more than 8 finished outfit photos" });
    }

    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(404).json({ message: "Completed order not found for this customer" });
    }

    const order = await OrderRequest.findOne({
      _id: orderId,
      customer: req.user.id,
      status: "COMPLETED",
    });
    if (!order) {
      return res.status(404).json({ message: "Completed order not found for this customer" });
    }

    const alreadyReviewed = await Review.findOne({ order: orderId });
    if (alreadyReviewed) {
      return res.status(409).json({ message: "This order has already been reviewed" });
    }

    const review = new Review({
      customer: req.user.id,
      tailor: order.tailor,
      order: orderId,
      rating: stars,
      comment,
      finishedImages: normalizeImageArray(finishedImages),
    });
    await review.save();

    const customer = await User.findById(req.user.id).select("name profileImage");

    const reviewWithCustomer = {
      id: review._id.toString(),
      _id: review._id.toString(),
      customer: customer
        ? { id: customer._id.toString(), _id: customer._id.toString(), name: customer.name, profileImage: toImageUrl(customer.profileImage) }
        : { id: req.user.id, _id: req.user.id, name: "Customer", profileImage: "" },
      tailor: order.tailor.toString(),
      order: orderId,
      rating: stars,
      comment,
      finishedImages: normalizeImageArray(review.finishedImages),
      createdAt: review.createdAt,
    };

    return res.status(201).json({ review: reviewWithCustomer });
  } catch (error) {
    return next(error);
  }
}

module.exports = { createReview };
