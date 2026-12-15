const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const jwtSecret = require("../config/jwtSecret");
const User = require("../models/User");
const TailorProfile = require("../models/TailorProfile");

const passwordRounds = 12;

function createToken(user) {
  return jwt.sign(
    {
      role: user.role,
      email: user.email,
    },
    jwtSecret,
    {
      subject: user._id.toString(),
      expiresIn: process.env.JWT_EXPIRES_IN || "7d",
      issuer: "find-your-own-designer",
    }
  );
}

function publicUser(user) {
  return {
    id: user._id.toString(),
    _id: user._id.toString(),
    name: user.name,
    email: user.email,
    phone: user.phone || "",
    location: user.location || "",
    bio: user.bio || "",
    role: user.role,
    isActive: user.isActive,
    profileImage: user.profileImage || "",
  };
}

async function register(req, res, next) {
  try {
    const { name, email, password, phone = "" } = req.body;
    const requestedRole = String(req.body.role ?? "CUSTOMER").trim().toUpperCase();
    const role = requestedRole === "DESIGNER" ? "TAILOR" : requestedRole;

    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ message: "Name, email, and password are required" });
    }
    if (typeof password !== "string" || password.length < 8 || password.length > 72) {
      return res.status(400).json({ message: "Password must be between 8 and 72 characters" });
    }
    if (!["CUSTOMER", "TAILOR"].includes(role)) {
      return res.status(409).json({ message: "Role must be CUSTOMER or TAILOR" });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({ message: "An account with this email already exists" });
    }

    const user = new User({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash: bcrypt.hashSync(password, passwordRounds),
      phone,
      role,
      isActive: true,
      profileImage: "",
    });
    await user.save();

    if (role === "TAILOR") {
      await TailorProfile.create({
        user: user._id,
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
      });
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
    const user = await User.findOne({ email: normalizedEmail }).select("+passwordHash");
    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    if (!user.isActive) {
      return res.status(401).json({ message: "Account is disabled. Contact support." });
    }

    const passwordValid = await bcrypt.compare(password, user.passwordHash);
    if (!passwordValid) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    return res.status(200).json({ user: publicUser(user), token: createToken(user) });
  } catch (error) {
    return next(error);
  }
}

module.exports = { register, login };
