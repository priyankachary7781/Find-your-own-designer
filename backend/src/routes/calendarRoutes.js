const express = require("express");
const { getCalendarSlots } = require("../controllers/calendarController");

const router = express.Router();

router.get("/slots/:tailorId", getCalendarSlots);

module.exports = router;