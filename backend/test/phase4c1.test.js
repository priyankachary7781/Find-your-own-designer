const assert = require("assert");
const http = require("http");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const request = require("supertest");
const { io: ioClient } = require("socket.io-client");

process.env.MONGODB_URI = "";
process.env.JWT_SECRET = "test-secure-secret-key-min-32-chars!!";
process.env.JWT_EXPIRES_IN = "7d";
process.env.PORT = "5003";
process.env.CLIENT_ORIGIN = "http://localhost:3000";

const User = require("../src/models/User");
const TailorProfile = require("../src/models/TailorProfile");
const Conversation = require("../src/models/Conversation");
const Message = require("../src/models/Message");
const { connectDatabase, disconnectDatabase } = require("../src/config/db");
const { register } = require("../src/controllers/authController");
const app = require("../src/app");
const { initSocket } = require("../src/socket");

let mongod;
let server;
let io;
let port;
let customer;
let customer2;
let designer;
let designer2;
const openClients = [];

function mockReq(body = {}, params = {}, query = {}, user = null) {
  return { body, params, query, user };
}

function mockRes() {
  const res = {};
  let statusCode = 200;
  let jsonBody = null;
  res.status = function (code) { statusCode = code; return res; };
  res.json = function (body) { jsonBody = body; return res; };
  return { res, getStatus: () => statusCode, getJson: () => jsonBody };
}

const next = (error) => { if (error) throw error; };

async function registerUser({ name, email, role }) {
  const resObj = mockRes();
  await register(mockReq({ name, email, password: "password123", role }), resObj.res, next);
  assert.strictEqual(resObj.getStatus(), 201, JSON.stringify(resObj.getJson()));
  const body = resObj.getJson();
  return { token: body.token, user: body.user };
}

function auth(token) {
  return { Authorization: `Bearer ${token}` };
}

async function createConversation() {
  const res = await request(server)
    .post("/api/conversations")
    .set(auth(customer.token))
    .send({ tailorId: designer.user.id });
  assert.strictEqual(res.status, 201, JSON.stringify(res.body));
  return res.body.conversation;
}

async function sendViaRest(conversationId, token, text) {
  const res = await request(server)
    .post(`/api/conversations/${conversationId}/messages`)
    .set(auth(token))
    .send({ text });
  assert.strictEqual(res.status, 201, JSON.stringify(res.body));
  return res.body.message;
}

function connectClient(token) {
  const client = ioClient(`http://127.0.0.1:${port}`, {
    auth: token ? { token } : {},
    transports: ["websocket"],
    forceNew: true,
    reconnection: false,
  });
  openClients.push(client);
  return client;
}

function waitForConnect(client) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Timed out waiting for socket connect")), 5000);
    client.once("connect", () => { clearTimeout(timer); resolve(); });
    client.once("connect_error", (error) => { clearTimeout(timer); reject(error); });
  });
}

function waitForConnectError(client) {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), 5000);
    client.once("connect_error", (error) => { clearTimeout(timer); resolve(error); });
    client.once("connect", () => { clearTimeout(timer); resolve(null); });
  });
}

function emitAck(client, event, payload) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timed out waiting for ack for ${event}`)), 5000);
    client.emit(event, payload, (response) => { clearTimeout(timer); resolve(response); });
  });
}

function waitForEvent(client, event, timeoutMs = 5000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timed out waiting for ${event}`)), timeoutMs);
    client.once(event, (payload) => { clearTimeout(timer); resolve(payload); });
  });
}

describe("Phase 4C.1 messaging", () => {
  before(async function () {
    this.timeout(60000);
    mongod = await MongoMemoryServer.create();
    process.env.MONGODB_URI = mongod.getUri();
    await connectDatabase();

    customer = await registerUser({ name: "Casey Customer", email: "msg-customer@example.com", role: "CUSTOMER" });
    customer2 = await registerUser({ name: "Other Customer", email: "msg-customer2@example.com", role: "CUSTOMER" });
    designer = await registerUser({ name: "Dana Designer", email: "msg-designer@example.com", role: "TAILOR" });
    designer2 = await registerUser({ name: "Eve Designer", email: "msg-designer2@example.com", role: "TAILOR" });

    server = http.createServer(app);
    io = initSocket(server);
    app.set("io", io);
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    port = server.address().port;
  });

  after(async function () {
    this.timeout(15000);
    for (const client of openClients.splice(0)) client.disconnect();
    if (io) await new Promise((resolve) => io.close(resolve));
    else if (server) await new Promise((resolve) => server.close(resolve));
    await disconnectDatabase();
    if (mongod) await mongod.stop();
  });

  beforeEach(async () => {
    await Message.deleteMany({});
    await Conversation.deleteMany({});
  });

  afterEach(() => {
    for (const client of openClients.splice(0)) client.disconnect();
  });

  describe("conversation creation and reuse", () => {
    it("creates a conversation for a customer-designer pair", async () => {
      const conversation = await createConversation();
      assert.strictEqual(conversation.customer, customer.user.id);
      assert.strictEqual(conversation.tailor, designer.user.id);
      assert.strictEqual(conversation.otherUser.id, designer.user.id);
      assert.strictEqual(await Conversation.countDocuments({}), 1);
    });

    it("reuses the existing conversation instead of duplicating the pair", async () => {
      const first = await createConversation();
      const res = await request(server)
        .post("/api/conversations")
        .set(auth(customer.token))
        .send({ tailorId: designer.user.id });
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.created, false);
      assert.strictEqual(res.body.conversation.id, first.id);
      assert.strictEqual(await Conversation.countDocuments({}), 1);
    });

    it("rejects designer-initiated creation, invalid tailor ids, and unknown designers", async () => {
      const designerAttempt = await request(server)
        .post("/api/conversations")
        .set(auth(designer.token))
        .send({ tailorId: designer2.user.id });
      assert.strictEqual(designerAttempt.status, 403);

      const invalid = await request(server)
        .post("/api/conversations")
        .set(auth(customer.token))
        .send({ tailorId: "not-an-id" });
      assert.strictEqual(invalid.status, 400);

      const unknown = await request(server)
        .post("/api/conversations")
        .set(auth(customer.token))
        .send({ tailorId: new mongoose.Types.ObjectId().toString() });
      assert.strictEqual(unknown.status, 404);

      const customerAsTailor = await request(server)
        .post("/api/conversations")
        .set(auth(customer.token))
        .send({ tailorId: customer2.user.id });
      assert.strictEqual(customerAsTailor.status, 404);
    });
  });

  describe("authenticated messaging endpoints", () => {
    it("requires authentication for listing, sending, and reading", async () => {
      const conversation = await createConversation();
      const list = await request(server).get("/api/conversations");
      assert.strictEqual(list.status, 401);
      const send = await request(server)
        .post(`/api/conversations/${conversation.id}/messages`)
        .send({ text: "hello" });
      assert.strictEqual(send.status, 401);
      const read = await request(server).post(`/api/conversations/${conversation.id}/read`).send({});
      assert.strictEqual(read.status, 401);
    });

    it("lets the customer send and the designer reply, deriving sender from the session", async () => {
      const conversation = await createConversation();

      const sent = await request(server)
        .post(`/api/conversations/${conversation.id}/messages`)
        .set(auth(customer.token))
        .send({ text: "  Hello, can you make this dress?  ", senderId: designer.user.id });
      assert.strictEqual(sent.status, 201);
      assert.strictEqual(sent.body.message.sender, customer.user.id);
      assert.strictEqual(sent.body.message.text, "Hello, can you make this dress?");

      const reply = await sendViaRest(conversation.id, designer.token, "Of course, share measurements please");
      assert.strictEqual(reply.sender, designer.user.id);

      const history = await request(server)
        .get(`/api/conversations/${conversation.id}/messages`)
        .set(auth(designer.token));
      assert.strictEqual(history.status, 200);
      assert.deepStrictEqual(
        history.body.messages.map((message) => message.text),
        ["Hello, can you make this dress?", "Of course, share measurements please"]
      );

      const listed = await request(server).get("/api/conversations").set(auth(customer.token));
      assert.strictEqual(listed.body.conversations[0].lastMessage, "Of course, share measurements please");
      assert.strictEqual(listed.body.conversations[0].otherUser.id, designer.user.id);
    });

    it("lists only conversations the caller participates in", async () => {
      await createConversation();
      const outsiderList = await request(server).get("/api/conversations").set(auth(customer2.token));
      assert.strictEqual(outsiderList.status, 200);
      assert.deepStrictEqual(outsiderList.body.conversations, []);
      assert.strictEqual(outsiderList.body.totalUnread, 0);

      const designerList = await request(server).get("/api/conversations").set(auth(designer.token));
      assert.strictEqual(designerList.body.conversations.length, 1);
      assert.strictEqual(designerList.body.conversations[0].otherUser.id, customer.user.id);
    });

    it("rejects invalid message content", async () => {
      const conversation = await createConversation();
      for (const body of [{ text: "   " }, {}, { text: 42 }, { text: "x".repeat(2001) }]) {
        const res = await request(server)
          .post(`/api/conversations/${conversation.id}/messages`)
          .set(auth(customer.token))
          .send(body);
        assert.strictEqual(res.status, 400, JSON.stringify(body).slice(0, 60));
      }
      assert.strictEqual(await Message.countDocuments({}), 0);
    });

    it("blocks unrelated customers and designers from every conversation operation", async () => {
      const conversation = await createConversation();
      await sendViaRest(conversation.id, customer.token, "private message");

      for (const [label, token] of [["customer2", customer2.token], ["designer2", designer2.token]]) {
        const read = await request(server)
          .get(`/api/conversations/${conversation.id}/messages`)
          .set(auth(token));
        assert.strictEqual(read.status, 403, label);
        const send = await request(server)
          .post(`/api/conversations/${conversation.id}/messages`)
          .set(auth(token))
          .send({ text: "intrusion" });
        assert.strictEqual(send.status, 403, label);
        const mark = await request(server)
          .post(`/api/conversations/${conversation.id}/read`)
          .set(auth(token))
          .send({});
        assert.strictEqual(mark.status, 403, label);
      }

      const missing = await request(server)
        .get(`/api/conversations/${new mongoose.Types.ObjectId().toString()}/messages`)
        .set(auth(customer.token));
      assert.strictEqual(missing.status, 404);
      const malformed = await request(server)
        .get("/api/conversations/not-an-id/messages")
        .set(auth(customer.token));
      assert.strictEqual(malformed.status, 404);
    });

    it("paginates message history newest-page-first with chronological order inside the page", async () => {
      const conversation = await createConversation();
      for (let i = 1; i <= 35; i += 1) {
        await Message.create({ conversation: conversation._id, sender: customer.user.id, text: `message ${i}` });
      }

      const page1 = await request(server)
        .get(`/api/conversations/${conversation.id}/messages?page=1&limit=30`)
        .set(auth(customer.token));
      assert.strictEqual(page1.status, 200);
      assert.strictEqual(page1.body.messages.length, 30);
      assert.strictEqual(page1.body.messages[0].text, "message 6");
      assert.strictEqual(page1.body.messages[29].text, "message 35");
      assert.deepStrictEqual(page1.body.pagination, { page: 1, limit: 30, total: 35, totalPages: 2, hasMore: true });

      const page2 = await request(server)
        .get(`/api/conversations/${conversation.id}/messages?page=2&limit=30`)
        .set(auth(customer.token));
      assert.strictEqual(page2.body.messages.length, 5);
      assert.strictEqual(page2.body.messages[0].text, "message 1");
      assert.strictEqual(page2.body.pagination.hasMore, false);
    });

    it("tracks unread counts and marks only the other participant's messages as read", async () => {
      const conversation = await createConversation();
      await sendViaRest(conversation.id, customer.token, "one");
      await sendViaRest(conversation.id, customer.token, "two");

      const designerList = await request(server).get("/api/conversations").set(auth(designer.token));
      assert.strictEqual(designerList.body.conversations[0].unreadCount, 2);
      assert.strictEqual(designerList.body.totalUnread, 2);

      const marked = await request(server)
        .post(`/api/conversations/${conversation.id}/read`)
        .set(auth(designer.token))
        .send({});
      assert.strictEqual(marked.status, 200);
      assert.strictEqual(marked.body.markedCount, 2);

      const customerList = await request(server).get("/api/conversations").set(auth(customer.token));
      assert.strictEqual(customerList.body.conversations[0].unreadCount, 0);

      const history = await request(server)
        .get(`/api/conversations/${conversation.id}/messages`)
        .set(auth(customer.token));
      assert.ok(history.body.messages.every((message) => message.readAt));

      const secondMark = await request(server)
        .post(`/api/conversations/${conversation.id}/read`)
        .set(auth(designer.token))
        .send({});
      assert.strictEqual(secondMark.body.markedCount, 0);
    });
  });

  describe("socket authentication, rooms, and real-time delivery", () => {
    it("rejects unauthenticated and invalid-token socket connections", async () => {
      const anonymous = connectClient(null);
      const anonymousError = await waitForConnectError(anonymous);
      assert.ok(anonymousError, "expected connect_error without a token");

      const forged = connectClient("not-a-real-token");
      const forgedError = await waitForConnectError(forged);
      assert.ok(forgedError, "expected connect_error with an invalid token");
    });

    it("verifies membership before joining a conversation room", async () => {
      const conversation = await createConversation();
      const member = connectClient(customer.token);
      await waitForConnect(member);
      const joined = await emitAck(member, "conversation:join", { conversationId: conversation.id });
      assert.deepStrictEqual(joined, { ok: true, conversationId: conversation.id });

      const outsider = connectClient(customer2.token);
      await waitForConnect(outsider);
      const denied = await emitAck(outsider, "conversation:join", { conversationId: conversation.id });
      assert.strictEqual(denied.ok, false);
      assert.match(denied.error, /access/i);
    });

    it("persists before broadcasting and delivers in real time to the other participant", async () => {
      const conversation = await createConversation();
      const customerSocket = connectClient(customer.token);
      const designerSocket = connectClient(designer.token);
      await Promise.all([waitForConnect(customerSocket), waitForConnect(designerSocket)]);
      await emitAck(customerSocket, "conversation:join", { conversationId: conversation.id });
      await emitAck(designerSocket, "conversation:join", { conversationId: conversation.id });

      const receivedPromise = waitForEvent(designerSocket, "message:new");
      const ack = await emitAck(customerSocket, "message:send", {
        conversationId: conversation.id,
        text: "Sent over socket",
        senderId: designer.user.id,
      });
      assert.strictEqual(ack.ok, true);
      assert.strictEqual(ack.message.sender, customer.user.id);

      const received = await receivedPromise;
      assert.strictEqual(received.text, "Sent over socket");
      assert.strictEqual(received.id, ack.message.id);

      const persisted = await Message.findOne({ conversation: conversation._id, text: "Sent over socket" });
      assert.ok(persisted, "message must be persisted");

      const history = await request(server)
        .get(`/api/conversations/${conversation.id}/messages`)
        .set(auth(designer.token));
      assert.ok(history.body.messages.some((message) => message.id === received.id));
    });

    it("does not deliver conversation events to outsiders and rejects outsider sends", async () => {
      const conversation = await createConversation();
      const customerSocket = connectClient(customer.token);
      const outsiderSocket = connectClient(customer2.token);
      await Promise.all([waitForConnect(customerSocket), waitForConnect(outsiderSocket)]);
      await emitAck(customerSocket, "conversation:join", { conversationId: conversation.id });

      const outsiderAck = await emitAck(outsiderSocket, "message:send", {
        conversationId: conversation.id,
        text: "let me in",
      });
      assert.strictEqual(outsiderAck.ok, false);

      let outsiderReceived = null;
      outsiderSocket.on("message:new", (message) => { outsiderReceived = message; });
      const ack = await emitAck(customerSocket, "message:send", {
        conversationId: conversation.id,
        text: "members only",
      });
      assert.strictEqual(ack.ok, true);
      await new Promise((resolve) => setTimeout(resolve, 400));
      assert.strictEqual(outsiderReceived, null);
      assert.strictEqual(await Message.countDocuments({ text: "let me in" }), 0);
    });

    it("rejects empty socket messages without persisting them", async () => {
      const conversation = await createConversation();
      const customerSocket = connectClient(customer.token);
      await waitForConnect(customerSocket);
      await emitAck(customerSocket, "conversation:join", { conversationId: conversation.id });
      const ack = await emitAck(customerSocket, "message:send", { conversationId: conversation.id, text: "   " });
      assert.strictEqual(ack.ok, false);
      assert.strictEqual(await Message.countDocuments({}), 0);
    });
  });
});
