const jwt = require("jsonwebtoken");
const jwtSecret = require("../config/jwtSecret");
const User = require("../models/User");

async function authMiddleware(req, res, next) {
  const authorization = req.get("Authorization") || "";
  const parts = authorization.split(" ");

  if (parts.length !== 2 || parts[0] !== "Bearer" || !parts[1]) {
    return res.status(401).json({ message: "Authentication required" });
  }

  const token = parts[1];

  try {
    const payload = jwt.verify(token, jwtSecret);

    if (payload.iss !== "find-your-own-designer") {
      return res.status(401).json({ message: "Invalid token issuer" });
    }

    const userId = payload.sub;
    if (!userId) {
      return res.status(401).json({ message: "Invalid token subject" });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }

    if (!user.isActive) {
      return res.status(401).json({ message: "Account is disabled. Contact support." });
    }

    req.user = {
      id: user._id.toString(),
      _id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      profileImage: user.profileImage || "",
    };

    return next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({ message: "Token has expired" });
    }
    if (error.name === "JsonWebTokenError") {
      return res.status(401).json({ message: "Invalid token" });
    }
    return res.status(401).json({ message: "Authentication failed" });
  }
}

module.exports = authMiddleware;
