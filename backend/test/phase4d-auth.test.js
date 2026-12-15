const assert = require("assert");
const { MongoMemoryServer } = require("mongodb-memory-server");
const request = require("supertest");

process.env.MONGODB_URI = "";
process.env.JWT_SECRET = "test-secure-secret-key-min-32-chars!!";
process.env.JWT_EXPIRES_IN = "7d";
process.env.CLIENT_ORIGIN = "http://localhost:3000";

const User = require("../src/models/User");
const TailorProfile = require("../src/models/TailorProfile");
const { connectDatabase, disconnectDatabase } = require("../src/config/db");
const { register } = require("../src/controllers/authController");
const app = require("../src/app");

let mongod;
let designer;
let customer;

function mockRes() {
  const res = {};
  let statusCode = 200;
  let jsonBody = null;
  res.status = function (code) { statusCode = code; return res; };
  res.json = function (body) { jsonBody = body; return res; };
  return { res, getStatus: () => statusCode, getJson: () => jsonBody };
}

const next = (error) => { if (error) throw error; };

describe("Phase 4D authentication role persistence", () => {
  before(async function () {
    this.timeout(60000);
    mongod = await MongoMemoryServer.create();
    process.env.MONGODB_URI = mongod.getUri();
    await connectDatabase();
  });

  after(async function () {
    this.timeout(15000);
    await disconnectDatabase();
    if (mongod) await mongod.stop();
  });

  it("persists TAILOR when a designer registers with role TAILOR", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ name: "Dana Designer", email: "p4d-designer@example.com", password: "password123", role: "TAILOR" })
      .expect(201);

    assert.strictEqual(res.body.user.role, "TAILOR");
    designer = res.body;

    const stored = await User.findOne({ email: "p4d-designer@example.com" });
    assert.strictEqual(stored.role, "TAILOR");

    const profile = await TailorProfile.findOne({ user: stored._id });
    assert.ok(profile, "TailorProfile should be created for a designer");
  });

  it("persists TAILOR when a designer registers with lowercase role designer", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ name: "Eve Designer", email: "p4d-designer2@example.com", password: "password123", role: "designer" })
      .expect(201);

    assert.strictEqual(res.body.user.role, "TAILOR");
    const stored = await User.findOne({ email: "p4d-designer2@example.com" });
    assert.strictEqual(stored.role, "TAILOR");
  });

  it("persists CUSTOMER when a customer registers and creates no TailorProfile", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ name: "Casey Customer", email: "p4d-customer@example.com", password: "password123", role: "CUSTOMER" })
      .expect(201);

    assert.strictEqual(res.body.user.role, "CUSTOMER");
    customer = res.body;

    const stored = await User.findOne({ email: "p4d-customer@example.com" });
    assert.strictEqual(stored.role, "CUSTOMER");

    const profile = await TailorProfile.findOne({ user: stored._id });
    assert.strictEqual(profile, null);
  });

  it("rejects an unsupported registration role", async () => {
    const resObj = mockRes();
    await register(
      { body: { name: "Bad Role", email: "p4d-bad@example.com", password: "password123", role: "ADMIN" }, params: {}, query: {}, user: null },
      resObj.res,
      next
    );
    assert.strictEqual(resObj.getStatus(), 409);
    assert.strictEqual(resObj.getJson().message, "Role must be CUSTOMER or TAILOR");

    const stored = await User.findOne({ email: "p4d-bad@example.com" });
    assert.strictEqual(stored, null);
  });

  it("returns the stored TAILOR role at designer login even when CUSTOMER was requested", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "p4d-designer@example.com", password: "password123", role: "CUSTOMER" })
      .expect(200);

    assert.strictEqual(res.body.user.role, "TAILOR");
  });

  it("returns the stored CUSTOMER role at customer login even when TAILOR was requested", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "p4d-customer@example.com", password: "password123", role: "TAILOR" })
      .expect(200);

    assert.strictEqual(res.body.user.role, "CUSTOMER");
    assert.ok(customer && customer.token);
  });

  it("blocks a designer token from the customer-only conversation creation route", async () => {
    const res = await request(app)
      .post("/api/conversations")
      .set("Authorization", `Bearer ${designer.token}`)
      .send({ tailorId: designer.user.id })
      .expect(403);

    assert.ok(res.body.message);
  });

  it("allows a customer token to create a conversation with a designer", async () => {
    const res = await request(app)
      .post("/api/conversations")
      .set("Authorization", `Bearer ${customer.token}`)
      .send({ tailorId: designer.user.id })
      .expect(201);

    assert.strictEqual(res.body.conversation.customer, customer.user.id);
    assert.strictEqual(res.body.conversation.tailor, designer.user.id);
  });
});
