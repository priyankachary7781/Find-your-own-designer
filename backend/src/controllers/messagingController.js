const mongoose = require("mongoose");
const User = require("../models/User");
const {
  findOrCreateConversation,
  getConversationForUser,
  listConversationsForUser,
  listMessages,
  markConversationRead,
  sendMessage,
  serializeConversation,
  serializeMessage,
} = require("../services/messagingService");

function conversationRoom(conversationId) {
  return `conversation:${conversationId}`;
}

function emitConversationUpdated(io, conversation, message) {
  if (!io) return;
  const payload = {
    conversationId: conversation._id.toString(),
    lastMessage: message.text,
    lastMessageAt: message.createdAt,
    message: serializeMessage(message),
  };
  io.to(`user:${conversation.customer}`).emit("conversation:updated", payload);
  io.to(`user:${conversation.tailor}`).emit("conversation:updated", payload);
}

async function listConversations(req, res, next) {
  try {
    const { conversations, totalUnread } = await listConversationsForUser(req.user);
    return res.status(200).json({ conversations, totalUnread });
  } catch (error) {
    return next(error);
  }
}

async function createConversation(req, res, next) {
  try {
    if (req.user.role !== "CUSTOMER") {
      return res.status(403).json({ message: "Only customers can start conversations" });
    }
    const { tailorId } = req.body || {};
    if (!mongoose.Types.ObjectId.isValid(tailorId)) {
      return res.status(400).json({ message: "A valid tailorId is required" });
    }
    const tailor = await User.findById(tailorId);
    if (!tailor || tailor.role !== "TAILOR") {
      return res.status(404).json({ message: "Designer not found" });
    }
    const { conversation, created } = await findOrCreateConversation(req.user.id, tailor._id);
    const otherById = new Map([[tailor._id.toString(), tailor]]);
    return res.status(created ? 201 : 200).json({
      conversation: serializeConversation(conversation, req.user.id, { otherById }),
      created,
    });
  } catch (error) {
    return next(error);
  }
}

async function getMessages(req, res, next) {
  try {
    const conversation = await getConversationForUser(req.params.id, req.user.id);
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 30));
    const { messages, pagination } = await listMessages(conversation._id, { page, limit });
    return res.status(200).json({
      conversation: serializeConversation(conversation, req.user.id),
      messages,
      pagination,
    });
  } catch (error) {
    if (error.status) return res.status(error.status).json({ message: error.message });
    return next(error);
  }
}

async function postMessage(req, res, next) {
  try {
    const conversation = await getConversationForUser(req.params.id, req.user.id);
    const message = await sendMessage(conversation, req.user.id, req.body?.text);
    const serialized = serializeMessage(message);
    const io = req.app.get("io");
    if (io) {
      io.to(conversationRoom(conversation._id)).emit("message:new", serialized);
      emitConversationUpdated(io, conversation, message);
    }
    return res.status(201).json({ message: serialized });
  } catch (error) {
    if (error.status) return res.status(error.status).json({ message: error.message });
    return next(error);
  }
}

async function markRead(req, res, next) {
  try {
    const conversation = await getConversationForUser(req.params.id, req.user.id);
    const { markedCount, readAt } = await markConversationRead(conversation._id, req.user.id);
    const io = req.app.get("io");
    if (io) {
      io.to(conversationRoom(conversation._id)).emit("messages:read", {
        conversationId: conversation._id.toString(),
        readBy: req.user.id,
        readAt,
      });
    }
    return res.status(200).json({
      conversationId: conversation._id.toString(),
      markedCount,
      readAt,
    });
  } catch (error) {
    if (error.status) return res.status(error.status).json({ message: error.message });
    return next(error);
  }
}

module.exports = { listConversations, createConversation, getMessages, postMessage, markRead };
