const express = require("express");
const { getTailor, listTailors } = require("../controllers/tailorController");

const router = express.Router();

router.get("/", listTailors);
router.get("/:id", getTailor);

module.exports = router;