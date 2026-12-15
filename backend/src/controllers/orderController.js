const mongoose = require("mongoose");
const OrderRequest = require("../models/OrderRequest");
const User = require("../models/User");
const TailorProfile = require("../models/TailorProfile");
const Review = require("../models/Review");
const { toImageUrl, normalizeImageArray } = require("../utils/imageAsset");

const allowedTransitions = {
  PENDING: ["ACCEPTED", "REJECTED"],
  ACCEPTED: ["IN_PROGRESS"],
  IN_PROGRESS: ["TRIAL_DONE", "READY_FOR_DELIVERY"],
  TRIAL_DONE: ["IN_PROGRESS", "READY_FOR_DELIVERY"],
  READY_FOR_DELIVERY: ["COMPLETED"],
  REJECTED: [],
  COMPLETED: [],
};

const activeStatuses = ["PENDING", "ACCEPTED", "IN_PROGRESS", "TRIAL_DONE", "READY_FOR_DELIVERY"];

function populateOrder(order, requestingUserId) {
  const customer = order.customer || {};
  const tailor = order.tailor || {};
  const hasReview = order.hasReview !== undefined ? order.hasReview : false;
  const direction = requestingUserId
    && customer._id
    && customer._id.toString() === requestingUserId
      ? "sent"
    : requestingUserId
    && tailor._id
    && tailor._id.toString() === requestingUserId
      ? "incoming"
      : null;

  return {
    id: order._id.toString(),
    _id: order._id.toString(),
    customer: customer._id
      ? { id: customer._id.toString(), _id: customer._id.toString(), name: customer.name || "", profileImage: toImageUrl(customer.profileImage) }
      : null,
    tailor: tailor._id
      ? { id: tailor._id.toString(), _id: tailor._id.toString(), name: tailor.name || "", profileImage: toImageUrl(tailor.profileImage) }
      : null,
    dressType: order.dressType,
    description: order.description,
    fabricDetails: order.fabricDetails,
    fabricProvided: order.fabricProvided,
    referenceImages: normalizeImageArray(order.referenceImages),
    budget: order.budget,
    measurements: order.measurements,
    targetDeliveryDate: order.targetDeliveryDate,
    trialDate: order.trialDate,
    status: order.status,
    tailorResponse: order.tailorResponse || {},
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    hasReview,
    direction,
  };
}

async function listOrders(req, res, next) {
  try {
    const orderDocuments = await OrderRequest.find({
      $or: [{ customer: req.user.id }, { tailor: req.user.id }],
    })
      .populate("customer", "name profileImage location")
      .populate("tailor", "name profileImage location")
      .sort({ createdAt: -1 });

    const requestingUserId = req.user.id;

    // hasReview is not stored on the order; derive it from the Review
    // collection in a single query so list responses are always accurate.
    const orderIds = orderDocuments.map((order) => order._id);
    const reviewDocs = orderIds.length > 0
      ? await Review.find({ order: { $in: orderIds } }).select("order").lean()
      : [];
    const reviewedOrderIds = new Set(reviewDocs.map((review) => review.order.toString()));

    const result = orderDocuments.map((order) => {
      const populated = populateOrder(order, requestingUserId);
      return { ...populated, hasReview: reviewedOrderIds.has(order._id.toString()) };
    });

    return res.status(200).json({ orders: result });
  } catch (error) {
    return next(error);
  }
}

async function createOrder(req, res, next) {
  try {
    if (!["CUSTOMER", "TAILOR"].includes(req.user.role)) {
      return res.status(403).json({ message: "Only customers and tailors can create order requests" });
    }

    const {
      tailorId,
      dressType,
      description = "",
      fabricDetails = "",
      fabricProvided = false,
      referenceImages = [],
      targetDeliveryDate,
      trialDate,
      budget,
      measurements,
    } = req.body;

    if (!tailorId || !dressType?.trim() || !targetDeliveryDate) {
      return res.status(400).json({ message: "Tailor, garment type, and target completion date are required" });
    }

    let tailor;
    try {
      tailor = await User.findById(tailorId);
    } catch (error) {
      return res.status(404).json({ message: "Tailor not found" });
    }
    if (!tailor || tailor.role !== "TAILOR") {
      return res.status(404).json({ message: "Tailor not found" });
    }

    if (!Array.isArray(referenceImages) || referenceImages.length > 10) {
      return res.status(400).json({ message: "Provide no more than 10 reference images" });
    }

    const targetDate = new Date(targetDeliveryDate);
    const trial = trialDate ? new Date(trialDate) : undefined;
    if (Number.isNaN(targetDate.getTime()) || (trial && Number.isNaN(trial.getTime()))) {
      return res.status(400).json({ message: "Order dates must be valid dates" });
    }
    if (trial && trial > targetDate) {
      return res.status(400).json({ message: "Trial date cannot be after the target completion date" });
    }

    let normalizedBudget = null;
    if (budget !== undefined && budget !== null && budget !== "") {
      normalizedBudget = Number(budget);
      if (!Number.isFinite(normalizedBudget) || normalizedBudget < 0) {
        return res.status(400).json({ message: "Budget must be a non-negative number" });
      }
    }

    const tailorProfile = await TailorProfile.findOne({ user: tailor._id });
    const targetKey = targetDate.toISOString().slice(0, 10);
    const targetWeekday = targetDate.getUTCDay();
    if (
      targetWeekday === 0 ||
      targetWeekday === 6 ||
      (tailorProfile && tailorProfile.blockedDates.some((date) => new Date(date).toISOString().slice(0, 10) === targetKey))
    ) {
      return res.status(409).json({ message: "The selected completion date is unavailable" });
    }

    const dayStart = new Date(`${targetKey}T00:00:00.000Z`);
    const dayEnd = new Date(dayStart);
    dayEnd.setUTCDate(dayEnd.getUTCDate() + 1);
    const scheduledOrders = await OrderRequest.countDocuments({
      tailor: tailor._id,
      status: { $in: activeStatuses },
      targetDeliveryDate: { $gte: dayStart, $lt: dayEnd },
    });
    if (scheduledOrders >= (tailorProfile ? tailorProfile.maxDailyOrders : 4)) {
      return res.status(409).json({ message: "The tailor has no remaining capacity on that date" });
    }

    const order = new OrderRequest({
      customer: req.user.id,
      tailor: tailor._id,
      dressType,
      description,
      fabricDetails,
      fabricProvided: Boolean(fabricProvided),
      referenceImages,
      budget: normalizedBudget,
      measurements: typeof measurements === "string" ? measurements.trim() : "",
      targetDeliveryDate: targetDate,
      trialDate: trial || null,
      status: "PENDING",
      tailorResponse: {},
    });
    await order.save();

    const populatedOrder = await OrderRequest.findById(order._id)
      .populate("customer", "name profileImage")
      .populate("tailor", "name profileImage");

    return res.status(201).json({ order: populateOrder(populatedOrder, req.user.id) });
  } catch (error) {
    return next(error);
  }
}

async function updateOrderStatus(req, res, next) {
  try {
    if (req.user.role !== "TAILOR") {
      return res.status(403).json({ message: "Only the assigned tailor can update an order" });
    }

    const { status, message, quotedPrice, estimatedDeliveryDate } = req.body;

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: "Order not found" });
    }

    const order = await OrderRequest.findOne({ _id: req.params.id, tailor: req.user.id });
    if (!order) return res.status(404).json({ message: "Order not found" });

    if (!allowedTransitions[order.status]?.includes(status)) {
      return res.status(400).json({ message: `Cannot change order from ${order.status} to ${status}` });
    }

    order.status = status;
    if (["ACCEPTED", "REJECTED"].includes(status)) {
      order.tailorResponse = order.tailorResponse || {};
      order.tailorResponse.message = message || "";
      order.tailorResponse.respondedAt = new Date();
    }
    if (quotedPrice !== undefined) {
      order.tailorResponse = order.tailorResponse || {};
      order.tailorResponse.quotedPrice = quotedPrice;
    }
    if (estimatedDeliveryDate !== undefined) {
      const deliveryDate = new Date(estimatedDeliveryDate);
      if (Number.isNaN(deliveryDate.getTime())) {
        return res.status(400).json({ message: "Estimated delivery date must be valid" });
      }
      order.tailorResponse = order.tailorResponse || {};
      order.tailorResponse.estimatedDeliveryDate = deliveryDate;
    }
    order.updatedAt = new Date();
    await order.save();

    const populatedOrder = await OrderRequest.findById(order._id)
      .populate("customer", "name profileImage")
      .populate("tailor", "name profileImage");

    // Check if a review exists for this order and customer
    let hasReview = false;
    if (populatedOrder.customer && populatedOrder.customer._id) {
      const existingReview = await Review.findOne({
        order: populatedOrder._id,
        customer: populatedOrder.customer._id,
      });
      hasReview = !!existingReview;
    }

    return res.status(200).json({ order: { ...populateOrder(populatedOrder, req.user.id), hasReview } });
  } catch (error) {
    return next(error);
  }
}

module.exports = { createOrder, listOrders, updateOrderStatus };
