const express = require("express");
const multer = require("multer");
const authMiddleware = require("../middleware/authMiddleware");
const { upload } = require("../controllers/uploadController");

const router = express.Router();
const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, callback) => {
    if (!file.mimetype.startsWith("image/")) {
      return callback(new multer.MulterError("LIMIT_UNEXPECTED_FILE", "file"));
    }
    return callback(null, true);
  },
});

router.post("/", authMiddleware, imageUpload.single("file"), upload);

module.exports = router;