const express = require("express");
const { createOrder, listOrders, updateOrderStatus } = require("../controllers/orderController");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/", authMiddleware, listOrders);
router.post("/", authMiddleware, createOrder);
router.patch("/:id/status", authMiddleware, updateOrderStatus);

module.exports = router;