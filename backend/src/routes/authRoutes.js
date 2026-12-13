const express = require("express");
const rateLimit = require("express-rate-limit");
const { login, register } = require("../controllers/authController");

const router = express.Router();

// Login rate limiting: 5 failed attempts per 15 minutes per IP (successful logins do not count)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  message: { message: "Too many login attempts. Please try again after 15 minutes." },
  standardHeaders: true,
  legacyHeaders: false,
  skipFailedRequests: false,
  skipSuccessfulRequests: true,
});

// Registration rate limiting: 3 attempts per 15 minutes per IP
const registerLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 3,
  message: { message: "Too many registration attempts. Please try again after 15 minutes." },
  standardHeaders: true,
  legacyHeaders: false,
  skipFailedRequests: false,
});

router.post("/login", loginLimiter, login);
router.post("/register", registerLimiter, register);

module.exports = router;
