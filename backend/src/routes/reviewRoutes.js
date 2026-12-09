const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const { createReview } = require("../controllers/reviewController");

const router = express.Router();

router.post("/", authMiddleware, createReview);

module.exports = router;