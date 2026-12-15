const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const {
  listConversations,
  createConversation,
  getMessages,
  postMessage,
  markRead,
} = require("../controllers/messagingController");

const router = express.Router();

router.get("/", authMiddleware, listConversations);
router.post("/", authMiddleware, createConversation);
router.get("/:id/messages", authMiddleware, getMessages);
router.post("/:id/messages", authMiddleware, postMessage);
router.post("/:id/read", authMiddleware, markRead);

module.exports = router;
