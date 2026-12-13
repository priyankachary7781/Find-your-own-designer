const assert = require("assert");
const { MongoMemoryServer } = require("mongodb-memory-server");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// Set test env before importing app modules
process.env.MONGODB_URI = ""; // will be set by mongomemoryserver
process.env.JWT_SECRET = "test-secure-secret-key-min-32-chars!!";
process.env.JWT_EXPIRES_IN = "7d";
process.env.PORT = "5001";
process.env.CLIENT_ORIGIN = "http://localhost:3000";

const User = require("../src/models/User");
const TailorProfile = require("../src/models/TailorProfile");
const OrderRequest = require("../src/models/OrderRequest");
const Review = require("../src/models/Review");
const { connectDatabase, disconnectDatabase } = require("../src/config/db");
const { addWorkingDays } = require("../src/services/smartCalendarService");

// Controllers
const { register, login } = require("../src/controllers/authController");
const { getCurrentProfile, updateCurrentProfile } = require("../src/controllers/profileController");
const { listTailors, getTailor } = require("../src/controllers/tailorController");
const { createOrder, listOrders, updateOrderStatus } = require("../src/controllers/orderController");
const { createReview } = require("../src/controllers/reviewController");
const { getCalendarSlots } = require("../src/controllers/calendarController");

let mongod;

// Helpers to create mock Express req/res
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

async function clearDb() {
  await User.deleteMany({});
  await TailorProfile.deleteMany({});
  await OrderRequest.deleteMany({});
  await Review.deleteMany({});
}

let customerUser, tailorUser, tailorProfile, testOrder;

describe("MongoDB Integration - Find Your Own Designer", () => {
  before(async function () {
    this.timeout(60000);
    mongod = await MongoMemoryServer.create();
    const uri = mongod.getUri();
    process.env.MONGODB_URI = uri;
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

  describe("1. Database Connection", () => {
    it("should connect to MongoDB successfully", async () => {
      assert.strictEqual(mongoose.connection.readyState, 1);
    });

    it("should have MONGODB_URI configured", () => {
      assert.ok(process.env.MONGODB_URI, "MONGODB_URI must be set");
    });
  });

  describe("2. Authentication - Registration", () => {
    it("should create a persistent customer user", async () => {
      const resObj = mockRes();
      await register(mockReq({
        name: "Priya Sharma",
        email: "customer@example.com",
        password: "password123",
        role: "CUSTOMER",
      }), resObj.res);

      assert.strictEqual(resObj.getStatus(), 201);
      const body = resObj.getJson();
      assert.ok(body.token, "JWT token should be returned");
      assert.strictEqual(body.user.email, "customer@example.com");
      assert.strictEqual(body.user.role, "CUSTOMER");
      assert.ok(body.user.id, "User should have an id");

      // Verify persistence by querying DB directly
      const dbUser = await User.findOne({ email: "customer@example.com" }).select("+passwordHash");
      assert.ok(dbUser, "User should exist in database");
      assert.strictEqual(dbUser.name, "Priya Sharma");
      assert.ok(dbUser.passwordHash, "Password hash should be stored");
      assert.notStrictEqual(dbUser.passwordHash, "password123", "Password should not be plaintext");
    });

    it("should create a designer user and tailor profile", async () => {
      const resObj = mockRes();
      await register(mockReq({
        name: "Tanvi Mehra",
        email: "tailor@example.com",
        password: "password123",
        role: "TAILOR",
      }), resObj.res);

      assert.strictEqual(resObj.getStatus(), 201);
      const body = resObj.getJson();
      assert.strictEqual(body.user.role, "TAILOR");

      // Verify tailor profile was created
      const dbProfile = await TailorProfile.findOne({ user: body.user.id });
      assert.ok(dbProfile, "Tailor profile should exist for designer");
      assert.strictEqual(dbProfile.verificationStatus, "PENDING");
      assert.strictEqual(dbProfile.maxDailyOrders, 4);
    });

    it("should reject duplicate email registration", async () => {
      await register(mockReq({
        name: "User One",
        email: "dup@example.com",
        password: "password123",
        role: "CUSTOMER",
      }), mockRes().res);

      const resObj = mockRes();
      await register(mockReq({
        name: "User Two",
        email: "DUP@example.com",
        password: "password123",
        role: "CUSTOMER",
      }), resObj.res);

      assert.strictEqual(resObj.getStatus(), 409);
      assert.ok(resObj.getJson().message.includes("already exists"));
    });

    it("should reject weak passwords", async () => {
      const resObj = mockRes();
      await register(mockReq({
        name: "Weak",
        email: "weak@example.com",
        password: "short",
        role: "CUSTOMER",
      }), resObj.res);

      assert.strictEqual(resObj.getStatus(), 400);
    });

    it("should hash passwords (not store plaintext)", async () => {
      await register(mockReq({
        name: "Hash Test",
        email: "hashtest@example.com",
        password: "mySecretPass123",
        role: "CUSTOMER",
      }), mockRes().res);

      const dbUser = await User.findOne({ email: "hashtest@example.com" }).select("+passwordHash");
      assert.ok(dbUser.passwordHash);
      const match = await bcrypt.compare("mySecretPass123", dbUser.passwordHash);
      assert.ok(match, "bcrypt.compare should match the stored hash");
      assert.notStrictEqual(dbUser.passwordHash, "mySecretPass123");
    });
  });

  describe("3. Authentication - Login", () => {
    beforeEach(async () => {
      await register(mockReq({
        name: "Login User",
        email: "login@example.com",
        password: "password123",
        role: "CUSTOMER",
      }), mockRes().res);
    });

    it("should login with correct credentials", async () => {
      const resObj = mockRes();
      await login(mockReq({
        email: "login@example.com",
        password: "password123",
        role: "CUSTOMER",
      }), resObj.res);

      assert.strictEqual(resObj.getStatus(), 200);
      const body = resObj.getJson();
      assert.ok(body.token, "Token should be returned");
      assert.strictEqual(body.user.email, "login@example.com");

      // Verify JWT is valid and contains user id
      const decoded = jwt.verify(body.token, process.env.JWT_SECRET);
      assert.strictEqual(decoded.role, "CUSTOMER");
      assert.strictEqual(decoded.sub, body.user.id);
    });

    it("should reject wrong password", async () => {
      const resObj = mockRes();
      await login(mockReq({
        email: "login@example.com",
        password: "wrongpassword",
        role: "CUSTOMER",
      }), resObj.res);

      assert.strictEqual(resObj.getStatus(), 401);
    });

    it("should reject unknown email", async () => {
      const resObj = mockRes();
      await login(mockReq({
        email: "nonexistent@example.com",
        password: "password123",
        role: "CUSTOMER",
      }), resObj.res);

      assert.strictEqual(resObj.getStatus(), 401);
    });
  });

  describe("4. Profile Management", () => {
    beforeEach(async () => {
      const resObj = mockRes();
      await register(mockReq({
        name: "Profile User",
        email: "profile@example.com",
        password: "password123",
        role: "CUSTOMER",
      }), resObj.res);
      customerUser = resObj.getJson().user;
    });

    it("should retrieve customer profile", async () => {
      const resObj = mockRes();
      await getCurrentProfile(mockReq({}, {}, {}, { id: customerUser.id, role: "CUSTOMER" }), resObj.res);

      assert.strictEqual(resObj.getStatus(), 200);
      const body = resObj.getJson();
      assert.strictEqual(body.user.name, "Profile User");
      assert.strictEqual(body.user.email, "profile@example.com");
      assert.strictEqual(body.tailorProfile, null);
    });

    it("should update customer profile", async () => {
      const resObj = mockRes();
      await updateCurrentProfile(mockReq({
        name: "Updated Name",
        location: "New City",
        bio: "New bio",
      }, {}, {}, { id: customerUser.id, role: "CUSTOMER" }), resObj.res);

      assert.strictEqual(resObj.getStatus(), 200);
      const body = resObj.getJson();
      assert.strictEqual(body.user.name, "Updated Name");
      assert.strictEqual(body.user.location, "New City");
      assert.strictEqual(body.user.bio, "New bio");

      // Verify persistence
      const dbUser = await User.findById(customerUser.id);
      assert.strictEqual(dbUser.name, "Updated Name");
      assert.strictEqual(dbUser.location, "New City");
    });

    it("should create and update designer profile", async () => {
      const regRes = mockRes();
      await register(mockReq({
        name: "Designer User",
        email: "designer@example.com",
        password: "password123",
        role: "TAILOR",
      }), regRes.res);
      const designerUserId = regRes.getJson().user.id;

      const resObj = mockRes();
      await updateCurrentProfile(mockReq({
        name: "Designer User",
        businessName: "Riya Designs",
        specialization: ["Bridal", "Evening Wear"],
        serviceTypes: ["Stitching", "Alterations"],
        location: "Delhi",
        startingPrice: 1500,
      }, {}, {}, { id: designerUserId, role: "TAILOR" }), resObj.res);

      assert.strictEqual(resObj.getStatus(), 200);
      const body = resObj.getJson();
      assert.ok(body.tailorProfile, "Tailor profile should be returned");
      assert.strictEqual(body.tailorProfile.businessName, "Riya Designs");
      assert.ok(body.tailorProfile.specialization.includes("Bridal"));
      assert.strictEqual(body.tailorProfile.startingPrice, 1500);

      // Verify persistence
      const dbProfile = await TailorProfile.findOne({ user: designerUserId });
      assert.ok(dbProfile);
      assert.strictEqual(dbProfile.businessName, "Riya Designs");
    });
  });

  describe("5. Designer Exploration", () => {
    beforeEach(async () => {
      // Create a designer user + profile
      await register(mockReq({
        name: "Tanvi Mehra",
        email: "tailor@example.com",
        password: "password123",
        role: "TAILOR",
      }), mockRes().res);

      const tailorUser = await User.findOne({ email: "tailor@example.com" });
      await TailorProfile.findOneAndUpdate(
        { user: tailorUser._id },
        {
          businessName: "Riya Designs",
          bio: "Bridal specialist",
          specialization: ["Bridal", "Evening Wear"],
          serviceTypes: ["Stitching", "Alterations"],
          location: "Delhi, India",
          startingPrice: 1500,
          priceRange: { min: 1500, max: 25000 },
          portfolioImages: [],
          rating: 4.8,
          reviewCount: 12,
          verificationStatus: "VERIFIED",
          blockedDates: [],
          maxDailyOrders: 4,
        },
        { upsert: true, new: true }
      );
    });

    it("should list all designers", async () => {
      const resObj = mockRes();
      await listTailors(mockReq({}, {}, {}, null), resObj.res);

      assert.strictEqual(resObj.getStatus(), 200);
      const body = resObj.getJson();
      assert.ok(Array.isArray(body.tailors));
      assert.strictEqual(body.tailors.length, 1);
      assert.strictEqual(body.tailors[0].businessName, "Riya Designs");
    });

    it("should filter designers by search term", async () => {
      const resObj = mockRes();
      await listTailors(mockReq({}, {}, { q: "Riya" }, null), resObj.res);

      assert.strictEqual(resObj.getStatus(), 200);
      const body = resObj.getJson();
      assert.strictEqual(body.tailors.length, 1);
    });

    it("should return empty for non-matching search", async () => {
      const resObj = mockRes();
      await listTailors(mockReq({}, {}, { q: "Nonexistent" }, null), resObj.res);

      assert.strictEqual(resObj.getStatus(), 200);
      assert.strictEqual(resObj.getJson().tailors.length, 0);
    });

    it("should retrieve individual designer profile", async () => {
      const profile = await TailorProfile.findOne();
      const resObj = mockRes();
      await getTailor(mockReq({}, { id: profile._id.toString() }, {}, null), resObj.res);

      assert.strictEqual(resObj.getStatus(), 200);
      const body = resObj.getJson();
      assert.ok(body.tailor);
      assert.strictEqual(body.tailor.businessName, "Riya Designs");
      assert.ok(Array.isArray(body.reviews));
    });
  });

  describe("6. Order Management", () => {
    beforeEach(async () => {
      // Create customer
      await register(mockReq({
        name: "Order Customer",
        email: "ordercust@example.com",
        password: "password123",
        role: "CUSTOMER",
      }), mockRes().res);
      customerUser = await User.findOne({ email: "ordercust@example.com" });

      // Create designer
      await register(mockReq({
        name: "Order Designer",
        email: "orderdes@example.com",
        password: "password123",
        role: "TAILOR",
      }), mockRes().res);
      tailorUser = await User.findOne({ email: "orderdes@example.com" });
      await TailorProfile.findOneAndUpdate(
        { user: tailorUser._id },
        {
          businessName: "Order Studio",
          specialization: ["Bridal"],
          serviceTypes: ["Stitching"],
          location: "Mumbai",
          startingPrice: 2000,
          maxDailyOrders: 4,
          blockedDates: [],
        },
        { upsert: true, new: true }
      );
    });

    it("should create an order request", async () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 10);

      const resObj = mockRes();
      await createOrder(mockReq({
        tailorId: tailorUser._id.toString(),
        dressType: "Bridal Lehenga",
        description: "Heavy embroidered lehenga",
        fabricDetails: "Silk with zardozi",
        fabricProvided: false,
        referenceImages: [],
        targetDeliveryDate: tomorrow.toISOString(),
        trialDate: new Date(Date.now() + 5 * 86400000).toISOString(),
        budget: 30000,
        measurements: "Chest 36, waist 30",
      }, {}, {}, { id: customerUser._id.toString(), role: "CUSTOMER" }), resObj.res);

      assert.strictEqual(resObj.getStatus(), 201);
      const body = resObj.getJson();
      assert.ok(body.order);
      assert.strictEqual(body.order.status, "PENDING");
      assert.strictEqual(body.order.dressType, "Bridal Lehenga");
      assert.ok(body.order.id);
      testOrder = body.order;
    });

    it("should reject order for weekend date", async () => {
      // Find a Saturday
      const date = new Date();
      while (date.getUTCDay() !== 6) {
        date.setDate(date.getDate() + 1);
      }

      const resObj = mockRes();
      await createOrder(mockReq({
        tailorId: tailorUser._id.toString(),
        dressType: "Weekend Dress",
        targetDeliveryDate: date.toISOString(),
      }, {}, {}, { id: customerUser._id.toString(), role: "CUSTOMER" }), resObj.res);

      assert.strictEqual(resObj.getStatus(), 409);
    });

    it("should list orders for a customer", async () => {
      // First create an order
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 10);
      await createOrder(mockReq({
        tailorId: tailorUser._id.toString(),
        dressType: "Test Order",
        targetDeliveryDate: tomorrow.toISOString(),
      }, {}, {}, { id: customerUser._id.toString(), role: "CUSTOMER" }), mockRes().res);

      const resObj = mockRes();
      await listOrders(mockReq({}, {}, {}, { id: customerUser._id.toString(), role: "CUSTOMER" }), resObj.res);

      assert.strictEqual(resObj.getStatus(), 200);
      assert.ok(resObj.getJson().orders.length >= 1);
    });

    it("should update order status (PENDING -> ACCEPTED)", async () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 10);
      const createRes = mockRes();
      await createOrder(mockReq({
        tailorId: tailorUser._id.toString(),
        dressType: "Status Test",
        targetDeliveryDate: tomorrow.toISOString(),
      }, {}, {}, { id: customerUser._id.toString(), role: "CUSTOMER" }), createRes.res);
      const orderId = createRes.getJson().order.id;

      const resObj = mockRes();
      await updateOrderStatus(mockReq({
        status: "ACCEPTED",
        message: "Accepted the order",
        quotedPrice: 25000,
        estimatedDeliveryDate: tomorrow.toISOString(),
      }, { id: orderId }, {}, { id: tailorUser._id.toString(), role: "TAILOR" }), resObj.res);

      assert.strictEqual(resObj.getStatus(), 200);
      assert.strictEqual(resObj.getJson().order.status, "ACCEPTED");

      // Verify persistence
      const dbOrder = await OrderRequest.findById(orderId);
      assert.strictEqual(dbOrder.status, "ACCEPTED");
      assert.strictEqual(dbOrder.tailorResponse.quotedPrice, 25000);
    });

    it("should reject invalid status transition", async () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 10);
      const createRes = mockRes();
      await createOrder(mockReq({
        tailorId: tailorUser._id.toString(),
        dressType: "Transition Test",
        targetDeliveryDate: tomorrow.toISOString(),
      }, {}, {}, { id: customerUser._id.toString(), role: "CUSTOMER" }), createRes.res);
      const orderId = createRes.getJson().order.id;

      // Try PENDING -> COMPLETED directly (invalid)
      const resObj = mockRes();
      await updateOrderStatus(mockReq({
        status: "COMPLETED",
      }, { id: orderId }, {}, { id: tailorUser._id.toString(), role: "TAILOR" }), resObj.res);

      assert.strictEqual(resObj.getStatus(), 400);
    });

    it("should prevent customer from updating order status", async () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 10);
      const createRes = mockRes();
      await createOrder(mockReq({
        tailorId: tailorUser._id.toString(),
        dressType: "Permission Test",
        targetDeliveryDate: tomorrow.toISOString(),
      }, {}, {}, { id: customerUser._id.toString(), role: "CUSTOMER" }), createRes.res);
      const orderId = createRes.getJson().order.id;

      const resObj = mockRes();
      await updateOrderStatus(mockReq({
        status: "ACCEPTED",
      }, { id: orderId }, {}, { id: customerUser._id.toString(), role: "CUSTOMER" }), resObj.res);

      assert.strictEqual(resObj.getStatus(), 403);
    });
  });

  describe("7. Reviews", () => {
    beforeEach(async () => {
      await register(mockReq({
        name: "Review Customer",
        email: "reviewcust@example.com",
        password: "password123",
        role: "CUSTOMER",
      }), mockRes().res);
      customerUser = await User.findOne({ email: "reviewcust@example.com" });

      await register(mockReq({
        name: "Review Designer",
        email: "revdes@example.com",
        password: "password123",
        role: "TAILOR",
      }), mockRes().res);
      tailorUser = await User.findOne({ email: "revdes@example.com" });
      await TailorProfile.findOneAndUpdate(
        { user: tailorUser._id },
        {
          businessName: "Review Studio",
          specialization: ["Bridal"],
          serviceTypes: ["Stitching"],
          location: "Mumbai",
          startingPrice: 2000,
          maxDailyOrders: 4,
          blockedDates: [],
        },
        { upsert: true, new: true }
      );

      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 10);
      const orderRes = mockRes();
      await createOrder(mockReq({
        tailorId: tailorUser._id.toString(),
        dressType: "Review Order",
        targetDeliveryDate: tomorrow.toISOString(),
      }, {}, {}, { id: customerUser._id.toString(), role: "CUSTOMER" }), orderRes.res);
      testOrder = await OrderRequest.findById(orderRes.getJson().order.id);
      testOrder.status = "COMPLETED";
      await testOrder.save();
    });

    it("should create a review for a completed order", async () => {
      const resObj = mockRes();
      await createReview(mockReq({
        orderId: testOrder._id.toString(),
        rating: 5,
        comment: "Great work!",
        finishedImages: ["https://example.com/photo1.jpg"],
      }, {}, {}, { id: customerUser._id.toString(), role: "CUSTOMER" }), resObj.res);

      assert.strictEqual(resObj.getStatus(), 201);
      const body = resObj.getJson();
      assert.ok(body.review);
      assert.strictEqual(body.review.rating, 5);
      assert.strictEqual(body.review.comment, "Great work!");

      // Verify persistence
      const dbReview = await Review.findOne({ order: testOrder._id });
      assert.ok(dbReview);
      assert.strictEqual(dbReview.rating, 5);

      // Verify tailor rating was updated
      const dbProfile = await TailorProfile.findOne({ user: tailorUser._id });
      assert.ok(dbProfile.reviewCount >= 1);
    });

    it("should reject review for non-completed order", async () => {
      const pendingOrder = await OrderRequest.create({
        customer: customerUser._id,
        tailor: tailorUser._id,
        dressType: "Pending Order",
        targetDeliveryDate: new Date(Date.now() + 86400000),
        status: "PENDING",
      });

      const resObj = mockRes();
      await createReview(mockReq({
        orderId: pendingOrder._id.toString(),
        rating: 5,
        comment: "Too early",
      }, {}, {}, { id: customerUser._id.toString(), role: "CUSTOMER" }), resObj.res);

      assert.strictEqual(resObj.getStatus(), 404);
    });

    it("should reject duplicate review", async () => {
      await createReview(mockReq({
        orderId: testOrder._id.toString(),
        rating: 5,
        comment: "First review",
      }, {}, {}, { id: customerUser._id.toString(), role: "CUSTOMER" }), mockRes().res);

      const resObj = mockRes();
      await createReview(mockReq({
        orderId: testOrder._id.toString(),
        rating: 3,
        comment: "Duplicate",
      }, {}, {}, { id: customerUser._id.toString(), role: "CUSTOMER" }), resObj.res);

      assert.strictEqual(resObj.getStatus(), 409);
    });

    it("should reject review from non-customer", async () => {
      const resObj = mockRes();
      await createReview(mockReq({
        orderId: testOrder._id.toString(),
        rating: 5,
        comment: "Designer trying to review",
      }, {}, {}, { id: tailorUser._id.toString(), role: "TAILOR" }), resObj.res);

      assert.strictEqual(resObj.getStatus(), 403);
    });
  });

  describe("8. Smart Calendar", () => {
    beforeEach(async () => {
      await register(mockReq({
        name: "Calendar Designer",
        email: "cal@example.com",
        password: "password123",
        role: "TAILOR",
      }), mockRes().res);
      tailorUser = await User.findOne({ email: "cal@example.com" });
      await TailorProfile.findOneAndUpdate(
        { user: tailorUser._id },
        {
          businessName: "Calendar Studio",
          specialization: ["Bridal"],
          serviceTypes: ["Stitching"],
          location: "Mumbai",
          startingPrice: 2000,
          maxDailyOrders: 2,
          blockedDates: [],
        },
        { upsert: true, new: true }
      );
    });

    it("should return calendar slots for a tailor", async () => {
      const from = new Date();
      from.setUTCHours(0, 0, 0, 0);
      const fromStr = from.toISOString().slice(0, 10);

      const resObj = mockRes();
      await getCalendarSlots(mockReq({}, { tailorId: tailorUser._id.toString() }, { from: fromStr, days: 7 }, null), resObj.res);

      assert.strictEqual(resObj.getStatus(), 200);
      const body = resObj.getJson();
      assert.ok(Array.isArray(body.slots));
      assert.strictEqual(body.maxDailyOrders, 2);
      assert.ok(body.slots.length >= 7);
    });

    it("should mark weekends as unavailable", async () => {
      // Find an upcoming Saturday
      const date = new Date();
      while (date.getUTCDay() !== 6) {
        date.setDate(date.getDate() + 1);
      }
      date.setUTCHours(0, 0, 0, 0);
      const fromStr = date.toISOString().slice(0, 10);

      const resObj = mockRes();
      await getCalendarSlots(mockReq({}, { tailorId: tailorUser._id.toString() }, { from: fromStr, days: 1 }, null), resObj.res);

      assert.strictEqual(resObj.getStatus(), 200);
      const slot = resObj.getJson().slots[0];
      assert.strictEqual(slot.available, false, "Saturday should be unavailable");
    });

    it("should return 404 for non-existent tailor", async () => {
      const resObj = mockRes();
      await getCalendarSlots(mockReq({}, { tailorId: "000000000000000000000000" }, {}, null), resObj.res);

      assert.strictEqual(resObj.getStatus(), 404);
    });
  });

  describe("9. Data Persistence (survives reconnect)", () => {
    it("should persist data after reconnecting to database", async () => {
      // Create a user
      await register(mockReq({
        name: "Persistence User",
        email: "persist@example.com",
        password: "password123",
        role: "CUSTOMER",
      }), mockRes().res);

      // Disconnect and reconnect
      await disconnectDatabase();
      await connectDatabase();

      // Verify user still exists
      const dbUser = await User.findOne({ email: "persist@example.com" });
      assert.ok(dbUser, "User should persist after reconnect");
      assert.strictEqual(dbUser.name, "Persistence User");
    });
  });

  describe("10. Utility Functions", () => {
    it("addWorkingDays should skip weekends", async () => {
      // Start on a Friday
      const friday = new Date("2026-12-11T00:00:00Z"); // Friday
      const result = addWorkingDays(friday, 3, []);
      // Fri + 3 working days = Mon, Tue, Wed = Wednesday
      assert.strictEqual(result.getUTCDay(), 3); // Wednesday
    });

    it("addWorkingDays should skip blocked dates", async () => {
      const monday = new Date("2026-12-07T00:00:00Z"); // Monday
      const result = addWorkingDays(monday, 2, ["2026-12-08"]); // Tuesday blocked
      // Mon + 2 working days = Wed (Tue blocked), Thu
      assert.strictEqual(result.getUTCDay(), 4); // Thursday
    });
  });
});
