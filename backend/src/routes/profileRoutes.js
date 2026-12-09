const express = require("express");
const { getCurrentProfile, updateCurrentProfile } = require("../controllers/profileController");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/me", authMiddleware, getCurrentProfile);
router.put("/", authMiddleware, updateCurrentProfile);

module.exports = router;