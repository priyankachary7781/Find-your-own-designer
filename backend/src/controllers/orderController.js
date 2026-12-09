// TODO: Replace with database persistence (Mongoose OrderRequest / Review / TailorProfile / User models)
const store = require("../mock/store");

const { users, tailorProfiles, orders, reviews, generateId, populateOrder, nowIso } = store;

const allowedTransitions = {
  PENDING: ["ACCEPTED", "REJECTED"],
  ACCEPTED: ["IN_PROGRESS"],
  IN_PROGRESS: ["TRIAL_DONE", "READY_FOR_DELIVERY"],
  TRIAL_DONE: ["IN_PROGRESS", "READY_FOR_DELIVERY"],
  READY_FOR_DELIVERY: ["COMPLETED"],
  REJECTED: [],
  COMPLETED: [],
};

function reviewOrder(order) {
  const populated = populateOrder(order);
  const hasReview = reviews.some(
    (r) => r.order === order.id && r.customer === populated.customer?.id
  );
  return { ...populated, hasReview };
}

async function listOrders(req, res, next) {
  try {
    const field = req.user.role === "TAILOR" ? "tailor" : "customer";
    const orderDocuments = orders
      .filter((order) => order[field] === req.user.id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const result = orderDocuments.map((order) => reviewOrder(order));
    return res.status(200).json({ orders: result });
  } catch (error) {
    return next(error);
  }
}

async function createOrder(req, res, next) {
  try {
    if (req.user.role !== "CUSTOMER") {
      return res.status(403).json({ message: "Only customers can create order requests" });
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
    } = req.body;

    if (!tailorId || !dressType?.trim() || !targetDeliveryDate) {
      return res.status(400).json({ message: "Tailor, garment type, and target completion date are required" });
    }

    const tailor = users.find((u) => u.id === tailorId && u.role === "TAILOR");
    if (!tailor) return res.status(404).json({ message: "Tailor not found" });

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

    const tailorProfile = tailorProfiles.find((p) => p.user === tailor._id);
    const targetKey = targetDate.toISOString().slice(0, 10);
    const targetWeekday = targetDate.getUTCDay();
    if (
      targetWeekday === 0 ||
      targetWeekday === 6 ||
      tailorProfile?.blockedDates.some((date) => new Date(date).toISOString().slice(0, 10) === targetKey)
    ) {
      return res.status(409).json({ message: "The selected completion date is unavailable" });
    }

    const dayStart = new Date(`${targetKey}T00:00:00.000Z`);
    const dayEnd = new Date(dayStart);
    dayEnd.setUTCDate(dayEnd.getUTCDate() + 1);
    const scheduledOrders = orders.filter(
      (o) =>
        o.tailor === tailor._id &&
        ["PENDING", "ACCEPTED", "IN_PROGRESS", "TRIAL_DONE", "READY_FOR_DELIVERY"].includes(o.status) &&
        new Date(o.targetDeliveryDate) >= dayStart &&
        new Date(o.targetDeliveryDate) < dayEnd
    );
    if (scheduledOrders >= (tailorProfile?.maxDailyOrders || 4)) {
      return res.status(409).json({ message: "The tailor has no remaining capacity on that date" });
    }

    const orderId = generateId();
    const order = {
      id: orderId,
      _id: orderId,
      customer: req.user.id,
      tailor: tailor._id,
      dressType,
      description,
      fabricDetails,
      fabricProvided: Boolean(fabricProvided),
      referenceImages,
      targetDeliveryDate: targetDate.toISOString(),
      trialDate: trial ? trial.toISOString() : null,
      status: "PENDING",
      tailorResponse: {},
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    orders.push(order);

    const populatedOrder = reviewOrder(order);
    return res.status(201).json({ order: populatedOrder });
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
    const order = orders.find((o) => o.id === req.params.id && o.tailor === req.user.id);
    if (!order) return res.status(404).json({ message: "Order not found" });

    if (!allowedTransitions[order.status]?.includes(status)) {
      return res.status(400).json({ message: `Cannot change order from ${order.status} to ${status}` });
    }

    order.status = status;
    if (["ACCEPTED", "REJECTED"].includes(status)) {
      order.tailorResponse = order.tailorResponse || {};
      order.tailorResponse.message = message || "";
      order.tailorResponse.respondedAt = nowIso();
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
      order.tailorResponse.estimatedDeliveryDate = deliveryDate.toISOString();
    }
    order.updatedAt = nowIso();

    return res.status(200).json({ order: reviewOrder(order) });
  } catch (error) {
    return next(error);
  }
}

module.exports = { createOrder, listOrders, updateOrderStatus };
