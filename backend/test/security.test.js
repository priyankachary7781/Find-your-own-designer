const assert = require("assert");
const jwt = require("jsonwebtoken");

// Set test env BEFORE importing modules that validate JWT_SECRET
process.env.JWT_SECRET = "test-secure-secret-key-min-32-chars!!";
process.env.JWT_EXPIRES_IN = "7d";

const jwtSecret = require("../src/config/jwtSecret");
const authMiddleware = require("../src/middleware/authMiddleware");

// Mock User model for middleware unit tests
const mockUser = {
  _id: "507f1f77bcf86cd799439011",
  name: "Test User",
  email: "test@example.com",
  role: "CUSTOMER",
  isActive: true,
  profileImage: "",
};
const mockDisabledUser = { ...mockUser, _id: "507f1f77bcf86cd799439013", isActive: false };
const mockTailorUser = { ...mockUser, _id: "507f1f77bcf86cd799439012", role: "TAILOR", email: "tailor@example.com" };

// Stub User.findById
const User = require("../src/models/User");
const originalFindById = User.findById.bind(User);

function mockRes() {
  const res = {};
  let statusCode = 200;
  let jsonBody = null;
  res.status = function (code) { statusCode = code; return res; };
  res.json = function (body) { jsonBody = body; return res; };
  return { res, getStatus: () => statusCode, getJson: () => jsonBody };
}

function mockReq(headers = {}) {
  return {
    headers,
    get: (key) => {
      const name = Object.keys(headers).find(
        (headerName) => headerName.toLowerCase() === String(key).toLowerCase()
      );
      return name ? headers[name] : "";
    },
  };
}

function makeValidToken(user) {
  return jwt.sign(
    { role: user.role, email: user.email },
    jwtSecret,
    { subject: user._id, expiresIn: "7d", issuer: "find-your-own-designer" }
  );
}

function makeInvalidSigToken() {
  return jwt.sign(
    { role: "CUSTOMER", email: "hacker@test.com" },
    "wrong-secret",
    { subject: "507f1f77bcf86cd799439011", expiresIn: "7d", issuer: "find-your-own-designer" }
  );
}

function makeExpiredToken(user) {
  return jwt.sign(
    { role: user.role, email: user.email },
    jwtSecret,
    { subject: user._id, expiresIn: "-1s", issuer: "find-your-own-designer" }
  );
}

describe("Security - JWT Authentication Middleware (Unit Tests)", () => {
  beforeEach(() => {
    User.findById = async (id) => {
      if (id === mockUser._id) return mockUser;
      if (id === mockTailorUser._id) return mockTailorUser;
      if (id === mockDisabledUser._id) return mockDisabledUser;
      return null;
    };
  });

  afterEach(() => {
    User.findById = originalFindById;
  });

  // Scenario 5: Missing JWT token
  it("5. should reject request with missing JWT token", async () => {
    const req = mockReq({});
    const { res, getStatus } = mockRes();
    let nextCalled = false;
    await authMiddleware(req, res, () => { nextCalled = true; });
    assert.strictEqual(nextCalled, false);
    assert.strictEqual(getStatus(), 401);
  });

  // Scenario 6: Malformed JWT token
  it("6. should reject malformed JWT token", async () => {
    const req = mockReq({ authorization: "NotBearer token123" });
    const { res, getStatus } = mockRes();
    let nextCalled = false;
    await authMiddleware(req, res, () => { nextCalled = true; });
    assert.strictEqual(nextCalled, false);
    assert.strictEqual(getStatus(), 401);
  });

  // Scenario 7: Invalid JWT signature
  it("7. should reject JWT with invalid signature", async () => {
    const req = mockReq({ authorization: `Bearer ${makeInvalidSigToken()}` });
    const { res, getStatus } = mockRes();
    let nextCalled = false;
    await authMiddleware(req, res, () => { nextCalled = true; });
    assert.strictEqual(nextCalled, false);
    assert.strictEqual(getStatus(), 401);
  });

  // Scenario 8: Expired JWT token
  it("8. should reject expired JWT token", async () => {
    const req = mockReq({ authorization: `Bearer ${makeExpiredToken(mockUser)}` });
    const { res, getStatus } = mockRes();
    let nextCalled = false;
    await authMiddleware(req, res, () => { nextCalled = true; });
    assert.strictEqual(nextCalled, false);
    assert.strictEqual(getStatus(), 401);
  });

  // Scenario 9: Valid JWT authentication
  it("9. should accept valid JWT token and attach trusted user from DB", async () => {
    const token = makeValidToken(mockUser);
    const req = mockReq({ authorization: `Bearer ${token}` });
    const { res, getStatus } = mockRes();
    let nextCalled = false;
    await authMiddleware(req, res, () => { nextCalled = true; });
    assert.strictEqual(nextCalled, true);
    assert.ok(req.user, "req.user should be attached");
    assert.strictEqual(req.user.id, mockUser._id);
    assert.strictEqual(req.user.role, "CUSTOMER");
    assert.strictEqual(req.user.isActive, true);
    assert.strictEqual(req.user.email, "test@example.com");
  });

  // Scenario 16: Disabled user token rejection
  it("16. should reject JWT token for disabled user", async () => {
    const token = makeValidToken(mockDisabledUser);
    const req = mockReq({ authorization: `Bearer ${token}` });
    const { res, getStatus } = mockRes();
    let nextCalled = false;
    await authMiddleware(req, res, () => { nextCalled = true; });
    assert.strictEqual(nextCalled, false);
    assert.strictEqual(getStatus(), 401);
  });
});

describe("Security - JWT Secret Configuration", () => {
  // Scenario 15: Missing/insecure JWT_SECRET
  it("15. should validate JWT_SECRET is secure", () => {
    assert.ok(jwtSecret, "JWT_SECRET should be loaded");
    assert.ok(jwtSecret.length >= 32, "JWT_SECRET should be at least 32 characters");
    assert.notStrictEqual(jwtSecret, "dev-secret-key-replace-in-production");
    assert.notStrictEqual(jwtSecret, "your_secure_random_secret");
  });
});
