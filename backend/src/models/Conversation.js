const mongoose = require("mongoose");

const conversationSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    tailor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    lastMessage: { type: String, trim: true, maxlength: 2000, default: "" },
    lastMessageAt: { type: Date, default: null },
  },
  { timestamps: true }
);

conversationSchema.index({ customer: 1, tailor: 1 }, { unique: true });
conversationSchema.index({ customer: 1, lastMessageAt: -1, updatedAt: -1 });
conversationSchema.index({ tailor: 1, lastMessageAt: -1, updatedAt: -1 });

module.exports = mongoose.model("Conversation", conversationSchema);
