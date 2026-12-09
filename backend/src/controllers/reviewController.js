// TODO: Replace with database persistence (Mongoose OrderRequest / Review models)
const store = require("../mock/store");

const { orders, reviews, generateId, users, nowIso } = store;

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

    const order = orders.find(
      (o) => o.id === orderId && o.customer === req.user.id && o.status === "COMPLETED"
    );
    if (!order) {
      return res.status(404).json({ message: "Completed order not found for this customer" });
    }

    const alreadyReviewed = reviews.some((r) => r.order === orderId);
    if (alreadyReviewed) {
      return res.status(409).json({ message: "This order has already been reviewed" });
    }

    const review = {
      id: generateId(),
      _id: generateId(),
      customer: req.user.id,
      tailor: order.tailor,
      order: orderId,
      rating: stars,
      comment,
      finishedImages,
      createdAt: nowIso(),
    };
    reviews.push(review);

    const customer = users.find((u) => u.id === req.user.id);
    const reviewWithCustomer = {
      ...review,
      customer: customer
        ? { id: customer.id, _id: customer._id, name: customer.name, profileImage: customer.profileImage || "" }
        : { id: req.user.id, _id: req.user.id, name: "Customer", profileImage: "" },
    };

    return res.status(201).json({ review: reviewWithCustomer });
  } catch (error) {
    return next(error);
  }
}

module.exports = { createReview };
