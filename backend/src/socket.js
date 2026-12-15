const jwt = require("jsonwebtoken");
const { Server } = require("socket.io");
const jwtSecret = require("./config/jwtSecret");
const User = require("./models/User");
const {
  getConversationForUser,
  sendMessage,
  serializeMessage,
} = require("./services/messagingService");

function allowedOrigins() {
  return (process.env.CLIENT_ORIGIN || "http://localhost:3000,http://localhost:3001,http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim());
}

function roomFor(conversationId) {
  return `conversation:${conversationId}`;
}

async function authenticateSocket(socket) {
  const token = socket.handshake.auth?.token;
  if (!token || typeof token !== "string") {
    throw new Error("Authentication required");
  }
  const payload = jwt.verify(token, jwtSecret);
  if (payload.iss !== "find-your-own-designer" || !payload.sub) {
    throw new Error("Authentication required");
  }
  const user = await User.findById(payload.sub);
  if (!user || !user.isActive) {
    throw new Error("Authentication required");
  }
  return {
    id: user._id.toString(),
    _id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    profileImage: user.profileImage || "",
  };
}

function initSocket(server) {
  if (server.__messagingIo) return server.__messagingIo;

  const io = new Server(server, {
    cors: {
      origin: allowedOrigins(),
      credentials: true,
      methods: ["GET", "POST"],
    },
  });

  io.use(async (socket, next) => {
    try {
      socket.user = await authenticateSocket(socket);
      return next();
    } catch {
      return next(new Error("Authentication required"));
    }
  });

  io.on("connection", (socket) => {
    socket.join(`user:${socket.user.id}`);

    socket.on("conversation:join", async (payload, ack) => {
      const respond = typeof ack === "function" ? ack : () => {};
      try {
        const conversation = await getConversationForUser(payload?.conversationId, socket.user.id);
        socket.join(roomFor(conversation._id));
        respond({ ok: true, conversationId: conversation._id.toString() });
      } catch (error) {
        respond({ ok: false, error: error.message || "Cannot join conversation" });
      }
    });

    socket.on("message:send", async (payload, ack) => {
      const respond = typeof ack === "function" ? ack : () => {};
      try {
        const conversation = await getConversationForUser(payload?.conversationId, socket.user.id);
        const message = await sendMessage(conversation, socket.user.id, payload?.text);
        const serialized = serializeMessage(message);
        io.to(roomFor(conversation._id)).emit("message:new", serialized);
        const updatedPayload = {
          conversationId: conversation._id.toString(),
          lastMessage: message.text,
          lastMessageAt: message.createdAt,
          message: serialized,
        };
        io.to(`user:${conversation.customer}`).emit("conversation:updated", updatedPayload);
        io.to(`user:${conversation.tailor}`).emit("conversation:updated", updatedPayload);
        respond({ ok: true, message: serialized });
      } catch (error) {
        respond({ ok: false, error: error.message || "Cannot send message" });
      }
    });
  });

  server.__messagingIo = io;
  return io;
}

module.exports = { initSocket };
