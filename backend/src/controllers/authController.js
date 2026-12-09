// TODO: Replace with database persistence (Mongoose User / TailorProfile models)
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const jwtSecret = require("../config/jwtSecret");
const store = require("../mock/store");

const { users, tailorProfiles, generateId, hashPassword, comparePassword, publicUser, nowIso } = store;

const passwordRounds = 12;

function createToken(user) {
  return jwt.sign(
    { role: user.role },
    jwtSecret,
    { subject: user.id, expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
  );
}

async function register(req, res, next) {
  try {
    const { name, email, password, phone = "", role = "CUSTOMER" } = req.body;

    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ message: "Name, email, and password are required" });
    }
    if (typeof password !== "string" || password.length < 8 || password.length > 72) {
      return res.status(400).json({ message: "Password must be between 8 and 72 characters" });
    }
    if (!["CUSTOMER", "TAILOR"].includes(role)) {
      return res.status(400).json({ message: "Role must be CUSTOMER or TAILOR" });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = users.find((u) => u.email === normalizedEmail);
    if (existingUser) {
      return res.status(409).json({ message: "An account with this email already exists" });
    }

    const userId = generateId();
    const user = {
      id: userId,
      _id: userId,
      name: name.trim(),
      email: normalizedEmail,
      passwordHash: hashPassword(password),
      phone,
      role,
      profileImage: "",
      createdAt: nowIso(),
    };
    users.push(user);

    try {
      if (role === "TAILOR") {
        const profileId = generateId();
        tailorProfiles.push({
          id: profileId,
          _id: profileId,
          user: userId,
          businessName: "",
          bio: "",
          specialization: [],
          serviceTypes: [],
          location: "",
          startingPrice: 0,
          priceRange: {},
          portfolioImages: [],
          rating: 0,
          reviewCount: 0,
          verificationStatus: "PENDING",
          blockedDates: [],
          maxDailyOrders: 4,
          createdAt: nowIso(),
        });
      }
    } catch (error) {
      const index = users.findIndex((u) => u.id === userId);
      if (index !== -1) users.splice(index, 1);
      throw error;
    }

    return res.status(201).json({ user: publicUser(user), token: createToken(user) });
  } catch (error) {
    return next(error);
  }
}

async function login(req, res, next) {
  try {
    const { email, password, role = "CUSTOMER" } = req.body;
    if (typeof email !== "string" || !email.trim() || typeof password !== "string" || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const requestedRole = String(role).trim().toUpperCase();
    const userRole = requestedRole === "DESIGNER" ? "TAILOR" : requestedRole;
    if (!["CUSTOMER", "TAILOR"].includes(userRole)) {
      return res.status(400).json({ message: "Role must be CUSTOMER or TAILOR" });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = users.find((u) => u.email === normalizedEmail);
    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const passwordValid = await comparePassword(password, user.passwordHash);
    if (!passwordValid) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    return res.status(200).json({ user: publicUser(user), token: createToken(user) });
  } catch (error) {
    return next(error);
  }
}

module.exports = { register, login };
