const express = require("express");
const multer = require("multer");
const rateLimit = require("express-rate-limit");
const authMiddleware = require("../middleware/authMiddleware");
const { upload, destroyImage } = require("../controllers/uploadController");

const router = express.Router();

const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, callback) => {
    if (!file.mimetype.startsWith("image/")) {
      return callback(new Error("Only image files are allowed"), false);
    }
    return callback(null, true);
  },
});

const uploadRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: "Too many upload attempts. Please try again later.",
});

const deleteRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: "Too many delete attempts. Please try again later.",
});

router.post(
  "/",
  authMiddleware,
  uploadRateLimit,
  imageUpload.single("file"),
  upload
);

router.delete(
  "/",
  authMiddleware,
  deleteRateLimit,
  destroyImage
);

module.exports = router;
