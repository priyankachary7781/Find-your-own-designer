const mongoose = require("mongoose");
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const TailorProfile = require("../models/TailorProfile");
const { toImageUrl } = require("../utils/imageAsset");

const MAX_MESSAGE_LENGTH = Message.MAX_MESSAGE_LENGTH;

function fail(status, message) {
  const error = new Error(message);
  error.status = status;
  throw error;
}

function idOf(value) {
  if (!value) return null;
  if (typeof value === "string") return value;
  const raw = value._id || value.id;
  return raw ? raw.toString() : value.toString();
}

function isParticipant(conversation, userId) {
  if (!conversation || !userId) return false;
  return idOf(conversation.customer) === userId.toString() || idOf(conversation.tailor) === userId.toString();
}

function validateMessageText(text) {
  if (typeof text !== "string") {
    fail(400, "Message text is required");
  }
  const trimmed = text.trim();
  if (!trimmed) {
    fail(400, "Message cannot be empty");
  }
  if (trimmed.length > MAX_MESSAGE_LENGTH) {
    fail(400, `Message must be at most ${MAX_MESSAGE_LENGTH} characters`);
  }
  return trimmed;
}

async function getConversationForUser(conversationId, userId) {
  if (!mongoose.Types.ObjectId.isValid(conversationId)) {
    fail(404, "Conversation not found");
  }
  const conversation = await Conversation.findById(conversationId);
  if (!conversation) {
    fail(404, "Conversation not found");
  }
  if (!isParticipant(conversation, userId)) {
    fail(403, "You do not have access to this conversation");
  }
  return conversation;
}

async function findOrCreateConversation(customerId, tailorId) {
  const existing = await Conversation.findOne({ customer: customerId, tailor: tailorId });
  if (existing) {
    return { conversation: existing, created: false };
  }
  try {
    const conversation = await Conversation.create({ customer: customerId, tailor: tailorId });
    return { conversation, created: true };
  } catch (error) {
    if (error && error.code === 11000) {
      const raced = await Conversation.findOne({ customer: customerId, tailor: tailorId });
      if (raced) return { conversation: raced, created: false };
    }
    throw error;
  }
}

function serializeMessage(message) {
  return {
    id: idOf(message),
    _id: idOf(message),
    conversation: idOf(message.conversation),
    sender: idOf(message.sender),
    text: message.text,
    readAt: message.readAt || null,
    createdAt: message.createdAt,
    updatedAt: message.updatedAt,
  };
}

function serializeUser(user, businessName = "") {
  if (!user) return null;
  return {
    id: idOf(user),
    _id: idOf(user),
    name: user.name || "",
    profileImage: toImageUrl(user.profileImage),
    role: user.role || "",
    businessName,
  };
}

function serializeConversation(conversation, viewerId, extras = {}) {
  const customerId = idOf(conversation.customer);
  const tailorId = idOf(conversation.tailor);
  const viewer = viewerId ? viewerId.toString() : null;
  const otherId = viewer === customerId ? tailorId : viewer === tailorId ? customerId : null;

  let otherUser = null;
  if (extras.otherById && otherId) {
    const businessName = otherId === tailorId ? extras.businessNameByTailorId?.get(otherId) || "" : "";
    otherUser = serializeUser(extras.otherById.get(otherId), businessName);
  } else if (otherId) {
    const populated =
      otherId === customerId
        ? conversation.customer && typeof conversation.customer === "object" && conversation.customer.name
          ? conversation.customer
          : null
        : conversation.tailor && typeof conversation.tailor === "object" && conversation.tailor.name
          ? conversation.tailor
          : null;
    otherUser = populated ? serializeUser(populated, extras.businessNameByTailorId?.get(otherId) || "") : { id: otherId, _id: otherId };
  }

  return {
    id: idOf(conversation),
    _id: idOf(conversation),
    customer: customerId,
    tailor: tailorId,
    lastMessage: conversation.lastMessage || "",
    lastMessageAt: conversation.lastMessageAt || null,
    createdAt: conversation.createdAt,
    updatedAt: conversation.updatedAt,
    otherUser,
    unreadCount: extras.unreadCount || 0,
  };
}

async function listConversationsForUser(user) {
  const query = user.role === "TAILOR" ? { tailor: user.id } : { customer: user.id };
  const conversations = await Conversation.find(query)
    .populate("customer", "name profileImage role")
    .populate("tailor", "name profileImage role")
    .sort({ lastMessageAt: -1, updatedAt: -1 });

  const otherById = new Map();
  const tailorIds = [];
  for (const conversation of conversations) {
    const other =
      user.id === idOf(conversation.customer) ? conversation.tailor : conversation.customer;
    if (other && typeof other === "object") {
      otherById.set(idOf(other), other);
    }
    tailorIds.push(idOf(conversation.tailor));
  }

  const businessNameByTailorId = new Map();
  if (tailorIds.length) {
    const profiles = await TailorProfile.find({ user: { $in: tailorIds } }).select("user businessName");
    for (const profile of profiles) {
      businessNameByTailorId.set(idOf(profile.user), profile.businessName || "");
    }
  }

  const serialized = [];
  let totalUnread = 0;
  for (const conversation of conversations) {
    const unreadCount = await Message.countDocuments({
      conversation: conversation._id,
      sender: { $ne: user.id },
      readAt: null,
    });
    totalUnread += unreadCount;
    serialized.push(serializeConversation(conversation, user.id, { otherById, businessNameByTailorId, unreadCount }));
  }

  return { conversations: serialized, totalUnread };
}

async function listMessages(conversationId, { page = 1, limit = 30 } = {}) {
  const total = await Message.countDocuments({ conversation: conversationId });
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const messages = await Message.find({ conversation: conversationId })
    .sort({ createdAt: -1, _id: -1 })
    .skip((page - 1) * limit)
    .limit(limit);
  messages.reverse();
  return {
    messages: messages.map(serializeMessage),
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasMore: page < totalPages,
    },
  };
}

async function sendMessage(conversation, senderId, text) {
  const cleanText = validateMessageText(text);
  const message = await Message.create({
    conversation: conversation._id || conversation.id,
    sender: senderId,
    text: cleanText,
  });
  await Conversation.findByIdAndUpdate(conversation._id || conversation.id, {
    lastMessage: cleanText,
    lastMessageAt: message.createdAt,
  });
  return message;
}

async function markConversationRead(conversationId, userId) {
  const readAt = new Date();
  const result = await Message.updateMany(
    { conversation: conversationId, sender: { $ne: userId }, readAt: null },
    { $set: { readAt } }
  );
  return { markedCount: result.modifiedCount || 0, readAt };
}

module.exports = {
  MAX_MESSAGE_LENGTH,
  validateMessageText,
  isParticipant,
  getConversationForUser,
  findOrCreateConversation,
  listConversationsForUser,
  listMessages,
  sendMessage,
  markConversationRead,
  serializeConversation,
  serializeMessage,
};
