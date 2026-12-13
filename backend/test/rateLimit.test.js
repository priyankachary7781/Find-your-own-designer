const assert = require("assert");
const bcrypt = require("bcryptjs");
const request = require("supertest");
const { MongoMemoryServer } = require("mongodb-memory-server");

process.env.MONGODB_URI = "";
process.env.JWT_SECRET = "test-secure-secret-key-min-32-chars!!";
process.env.JWT_EXPIRES_IN = "7d";
process.env.CLIENT_ORIGIN = "http://localhost:3000";

const User = require("../src/models/User");
const { connectDatabase, disconnectDatabase } = require("../src/config/db");

const LOGIN_EMAIL = "ratelimit-login@example.com";
const LOGIN_PASSWORD = "password123";
const TOO_MANY_LOGIN = "Too many login attempts. Please try again after 15 minutes.";
const TOO_MANY_REGISTER = "Too many registration attempts. Please try again after 15 minutes.";

let mongod;
let agent;
let registerCounter = 0;

function loadFreshApp() {
  delete require.cache[require.resolve("../src/routes/authRoutes")];
  delete require.cache[require.resolve("../src/app")];
  return require("../src/app");
}

async function postLogin(password) {
  return agent
    .post("/api/auth/login")
    .send({ email: LOGIN_EMAIL, password, role: "CUSTOMER" });
}

async function postSuccessfulLogin() {
  const res = await postLogin(LOGIN_PASSWORD);
  assert.strictEqual(res.status, 200);
  assert.ok(res.body.token);
  await new Promise((resolve) => setTimeout(resolve, 10));
  return res;
}

async function postFailedLogin() {
  const res = await postLogin("wrongpassword123");
  assert.strictEqual(res.status, 401);
  return res;
}

async function postRegister() {
  registerCounter += 1;
  return agent
    .post("/api/auth/register")
    .send({
      name: `Rate Limit User ${registerCounter}`,
      email: `ratelimit-register-${registerCounter}@example.com`,
      password: "password123",
      role: "CUSTOMER",
    });
}

describe("Auth rate limiting (HTTP)", () => {
  before(async function () {
    this.timeout(60000);
    mongod = await MongoMemoryServer.create();
    process.env.MONGODB_URI = mongod.getUri();
    await connectDatabase();
    await User.create({
      name: "Rate Limit Login User",
      email: LOGIN_EMAIL,
      passwordHash: bcrypt.hashSync(LOGIN_PASSWORD, 12),
      role: "CUSTOMER",
      isActive: true,
    });
  });

  after(async function () {
    this.timeout(10000);
    await disconnectDatabase();
    if (mongod) await mongod.stop();
  });

  beforeEach(() => {
    agent = request(loadFreshApp());
  });

  it("does not count successful logins toward the login limit", async () => {
    for (let i = 0; i < 6; i += 1) {
      const res = await postSuccessfulLogin();
      assert.strictEqual(res.headers["ratelimit-limit"], "5");
    }

    const failed = await postFailedLogin();
    assert.strictEqual(failed.headers["ratelimit-limit"], "5");
    assert.strictEqual(failed.headers["ratelimit-remaining"], "4");
  });

  it("counts failed logins and blocks the sixth failed attempt", async () => {
    for (let i = 0; i < 5; i += 1) {
      const res = await postFailedLogin();
      assert.strictEqual(res.headers["ratelimit-limit"], "5");
      assert.strictEqual(res.headers["ratelimit-remaining"], String(4 - i));
    }

    const sixth = await postLogin("wrongpassword123");
    assert.strictEqual(sixth.status, 429);
    assert.strictEqual(sixth.body.message, TOO_MANY_LOGIN);
    assert.strictEqual(sixth.headers["ratelimit-limit"], "5");
    assert.strictEqual(sixth.headers["ratelimit-remaining"], "0");
    assert.ok(sixth.headers["ratelimit-reset"]);

    const correctWhileBlocked = await postLogin(LOGIN_PASSWORD);
    assert.strictEqual(correctWhileBlocked.status, 429);
    assert.strictEqual(correctWhileBlocked.body.message, TOO_MANY_LOGIN);
  });

  it("blocks the fourth registration request", async () => {
    for (let i = 0; i < 3; i += 1) {
      const res = await postRegister();
      assert.strictEqual(res.status, 201);
      assert.strictEqual(res.headers["ratelimit-limit"], "3");
      assert.strictEqual(res.headers["ratelimit-remaining"], String(2 - i));
    }

    const fourth = await postRegister();
    assert.strictEqual(fourth.status, 429);
    assert.strictEqual(fourth.body.message, TOO_MANY_REGISTER);
    assert.strictEqual(fourth.headers["ratelimit-limit"], "3");
    assert.strictEqual(fourth.headers["ratelimit-remaining"], "0");
    assert.ok(fourth.headers["ratelimit-reset"]);
  });

  it("keeps counters independent when registration is exhausted", async () => {
    for (let i = 0; i < 3; i += 1) {
      const res = await postRegister();
      assert.strictEqual(res.status, 201);
    }
    const blockedRegister = await postRegister();
    assert.strictEqual(blockedRegister.status, 429);

    await postSuccessfulLogin();
  });

  it("keeps counters independent when login is exhausted", async () => {
    for (let i = 0; i < 5; i += 1) {
      await postFailedLogin();
    }
    const blockedLogin = await postLogin("wrongpassword123");
    assert.strictEqual(blockedLogin.status, 429);
    assert.strictEqual(blockedLogin.body.message, TOO_MANY_LOGIN);

    const res = await postRegister();
    assert.strictEqual(res.status, 201);
    assert.strictEqual(res.headers["ratelimit-limit"], "3");
    assert.strictEqual(res.headers["ratelimit-remaining"], "2");
  });
});
