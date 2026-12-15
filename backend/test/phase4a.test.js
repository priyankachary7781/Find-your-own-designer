const assert = require("assert");
const { MongoMemoryServer } = require("mongodb-memory-server");

// Set test env before importing app modules (mirrors integration.test.js)
process.env.MONGODB_URI = "";
process.env.JWT_SECRET = "test-secure-secret-key-min-32-chars!!";
process.env.JWT_EXPIRES_IN = "7d";
process.env.PORT = "5002";
process.env.CLIENT_ORIGIN = "http://localhost:3000";
delete process.env.CLOUDINARY_CLOUD_NAME;
delete process.env.CLOUDINARY_API_KEY;
delete process.env.CLOUDINARY_API_SECRET;

const User = require("../src/models/User");
const TailorProfile = require("../src/models/TailorProfile");
const OrderRequest = require("../src/models/OrderRequest");
const Review = require("../src/models/Review");
const { connectDatabase, disconnectDatabase } = require("../src/config/db");
const { register } = require("../src/controllers/authController");
const { updateCurrentProfile } = require("../src/controllers/profileController");
const { createOrder, listOrders, updateOrderStatus } = require("../src/controllers/orderController");
const { createReview } = require("../src/controllers/reviewController");
const { destroyImage } = require("../src/controllers/uploadController");

let mongod;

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

async function clearDb() {
  await User.deleteMany({});
  await TailorProfile.deleteMany({});
  await OrderRequest.deleteMany({});
  await Review.deleteMany({});
}

async function registerUser({ name, email, role }) {
  const resObj = mockRes();
  await register(mockReq({ name, email, password: "password123", role }), resObj.res, next);
  assert.strictEqual(resObj.getStatus(), 201);
  return resObj.getJson().user;
}

const ASSET_A = {
  url: "https://res.cloudinary.com/demo/image/upload/v1/find-your-own-designer/customer/photo-a.jpg",
  publicId: "find-your-own-designer/customer/photo-a",
  format: "jpg",
  width: 800,
  height: 1000,
  bytes: 123456,
};

const ASSET_B = {
  url: "https://res.cloudinary.com/demo/image/upload/v1/find-your-own-designer/customer/photo-b.jpg",
  publicId: "find-your-own-designer/customer/photo-b",
  format: "jpg",
  width: 900,
  height: 1100,
  bytes: 234567,
};

describe("Phase 4A regressions", () => {
  before(async function () {
    this.timeout(60000);
    mongod = await MongoMemoryServer.create();
    process.env.MONGODB_URI = mongod.getUri();
    await connectDatabase();
  });

  after(async function () {
    this.timeout(10000);
    await disconnectDatabase();
    if (mongod) await mongod.stop();
  });

  beforeEach(async () => {
    await clearDb();
  });

  describe("FIX 1 - DELETE /upload body handling", () => {
    it("rejects requests without a publicId in the body (the old broken client sent none)", async () => {
      const customer = await registerUser({ name: "Casey Customer", email: "casey@example.com", role: "CUSTOMER" });
      const resObj = mockRes();
      await destroyImage(mockReq({}, {}, {}, { id: customer.id, role: "CUSTOMER" }), resObj.res, next);
      assert.strictEqual(resObj.getStatus(), 400);
      assert.match(resObj.getJson().message, /publicId is required/);
    });

    it("accepts a publicId sent in the JSON body (passes validation, stops at Cloudinary config/ownership)", async () => {
      const customer = await registerUser({ name: "Casey Customer", email: "casey@example.com", role: "CUSTOMER" });
      const resObj = mockRes();
      await destroyImage(
        mockReq({ publicId: ASSET_A.publicId }, {}, {}, { id: customer.id, role: "CUSTOMER" }),
        resObj.res,
        next
      );
      // 503 = Cloudinary not configured in tests; 403 = no ownership reference.
      // Either proves the publicId was read from the body (not 400).
      assert.ok([403, 503].includes(resObj.getStatus()), `expected 403 or 503, got ${resObj.getStatus()}`);
    });
  });

  describe("FIX 2 - profile image preservation", () => {
    it("keeps the stored asset object when the client echoes back only its URL string", async () => {
      const customer = await registerUser({ name: "Casey Customer", email: "casey@example.com", role: "CUSTOMER" });
      const authUser = { id: customer.id, role: "CUSTOMER" };

      // 1) Save with a real Cloudinary asset object
      let resObj = mockRes();
      await updateCurrentProfile(mockReq({ profileImage: ASSET_A }, {}, {}, authUser), resObj.res, next);
      assert.strictEqual(resObj.getStatus(), 200);
      let stored = await User.findById(customer.id).lean();
      assert.strictEqual(stored.profileImage.publicId, ASSET_A.publicId);

      // 2) Save again echoing only the URL string (what /profile/me responses produce)
      resObj = mockRes();
      await updateCurrentProfile(
        mockReq({ name: "Casey Renamed", profileImage: ASSET_A.url }, {}, {}, authUser),
        resObj.res,
        next
      );
      assert.strictEqual(resObj.getStatus(), 200);
      stored = await User.findById(customer.id).lean();
      assert.strictEqual(stored.name, "Casey Renamed");
      assert.strictEqual(
        stored.profileImage.publicId,
        ASSET_A.publicId,
        "unchanged image must keep its stored asset object (publicId preserved)"
      );

      // 3) Replace with a new asset -> stored value updates
      resObj = mockRes();
      await updateCurrentProfile(mockReq({ profileImage: ASSET_B }, {}, {}, authUser), resObj.res, next);
      assert.strictEqual(resObj.getStatus(), 200);
      stored = await User.findById(customer.id).lean();
      assert.strictEqual(stored.profileImage.publicId, ASSET_B.publicId);

      // 4) Save without profileImage at all -> untouched
      resObj = mockRes();
      await updateCurrentProfile(mockReq({ location: "Jaipur" }, {}, {}, authUser), resObj.res, next);
      assert.strictEqual(resObj.getStatus(), 200);
      stored = await User.findById(customer.id).lean();
      assert.strictEqual(stored.location, "Jaipur");
      assert.strictEqual(stored.profileImage.publicId, ASSET_B.publicId);
    });
  });

  describe("FIX 3 - budget and measurements persistence", () => {
    it("stores and returns budget + measurements; legacy orders without them still work", async () => {
      const customer = await registerUser({ name: "Casey Customer", email: "casey@example.com", role: "CUSTOMER" });
      const tailor = await registerUser({ name: "Tara Tailor", email: "tara@example.com", role: "TAILOR" });
      const customerAuth = { id: customer.id, role: "CUSTOMER" };

      // Order WITH budget (string, as the frontend sends) + measurements
      let resObj = mockRes();
      await createOrder(
        mockReq(
          {
            tailorId: tailor.id,
            dressType: "Bridal Gown",
            targetDeliveryDate: "2030-01-07",
            budget: "15000",
            measurements: "Chest 36, Waist 28, Hip 38, Shoulder 15",
          },
          {},
          {},
          customerAuth
        ),
        resObj.res,
        next
      );
      assert.strictEqual(resObj.getStatus(), 201);
      const created = resObj.getJson().order;
      assert.strictEqual(created.budget, 15000);
      assert.strictEqual(created.measurements, "Chest 36, Waist 28, Hip 38, Shoulder 15");

      const stored = await OrderRequest.findById(created._id).lean();
      assert.strictEqual(stored.budget, 15000);
      assert.strictEqual(stored.measurements, "Chest 36, Waist 28, Hip 38, Shoulder 15");

      // Order WITHOUT budget/measurements (pre-fix shape) still creates + lists
      resObj = mockRes();
      await createOrder(
        mockReq({ tailorId: tailor.id, dressType: "Kurta", targetDeliveryDate: "2030-01-08" }, {}, {}, customerAuth),
        resObj.res,
        next
      );
      assert.strictEqual(resObj.getStatus(), 201);
      assert.ok(!resObj.getJson().order.budget);

      // Invalid budgets are rejected
      for (const badBudget of ["-100", "not-a-number"]) {
        const badRes = mockRes();
        await createOrder(
          mockReq(
            { tailorId: tailor.id, dressType: "Kurta", targetDeliveryDate: "2030-01-09", budget: badBudget },
            {},
            {},
            customerAuth
          ),
          badRes.res,
          next
        );
        assert.strictEqual(badRes.getStatus(), 400, `budget "${badBudget}" should be rejected`);
      }

      // Tailor sees the budget via the order list
      const listRes = mockRes();
      await listOrders(mockReq({}, {}, {}, { id: tailor.id, role: "TAILOR" }), listRes.res, next);
      const listed = listRes.getJson().orders.find((order) => order._id === created._id);
      assert.strictEqual(listed.budget, 15000);
      assert.strictEqual(listed.measurements, "Chest 36, Waist 28, Hip 38, Shoulder 15");
    });
  });

  describe("FIX 4 - hasReview in order listings", () => {
    it("returns hasReview=false before review and true after, and still blocks duplicates", async () => {
      const customer = await registerUser({ name: "Casey Customer", email: "casey@example.com", role: "CUSTOMER" });
      const tailor = await registerUser({ name: "Tara Tailor", email: "tara@example.com", role: "TAILOR" });
      const customerAuth = { id: customer.id, role: "CUSTOMER" };
      const tailorAuth = { id: tailor.id, role: "TAILOR" };

      let resObj = mockRes();
      await createOrder(
        mockReq({ tailorId: tailor.id, dressType: "Saree Blouse", targetDeliveryDate: "2030-01-10" }, {}, {}, customerAuth),
        resObj.res,
        next
      );
      assert.strictEqual(resObj.getStatus(), 201);
      const orderId = resObj.getJson().order._id;

      // Walk the order to completion as the tailor
      for (const status of ["ACCEPTED", "IN_PROGRESS", "TRIAL_DONE", "READY_FOR_DELIVERY", "COMPLETED"]) {
        const stepRes = mockRes();
        await updateOrderStatus(mockReq({ status }, { id: orderId }, {}, tailorAuth), stepRes.res, next);
        assert.strictEqual(stepRes.getStatus(), 200, `transition to ${status} should succeed`);
      }

      // Before review: hasReview must be false in the listing
      let listRes = mockRes();
      await listOrders(mockReq({}, {}, {}, customerAuth), listRes.res, next);
      let listed = listRes.getJson().orders.find((order) => order._id === orderId);
      assert.strictEqual(listed.hasReview, false);

      // Submit the review
      const reviewRes = mockRes();
      await createReview(mockReq({ orderId, rating: 5, comment: "Beautiful stitching!" }, {}, {}, customerAuth), reviewRes.res, next);
      assert.strictEqual(reviewRes.getStatus(), 201);

      // After review: listing must report hasReview=true (form can stay hidden)
      listRes = mockRes();
      await listOrders(mockReq({}, {}, {}, customerAuth), listRes.res, next);
      listed = listRes.getJson().orders.find((order) => order._id === orderId);
      assert.strictEqual(listed.hasReview, true);

      // Duplicate submission still rejected
      const dupeRes = mockRes();
      await createReview(mockReq({ orderId, rating: 4, comment: "Second try" }, {}, {}, customerAuth), dupeRes.res, next);
      assert.strictEqual(dupeRes.getStatus(), 409);
    });
  });
});
