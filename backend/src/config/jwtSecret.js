const crypto = require("crypto");

const JWT_SECRET = process.env.JWT_SECRET;

const INSECURE_DEFAULTS = [
  "dev-secret-key-replace-in-production",
  "your_secure_random_secret",
  "secret",
  "jwtsecret",
  "changeme",
];

function isInsecureSecret(secret) {
  if (!secret || typeof secret !== "string") return true;
  if (secret.length < 32) return true;
  if (INSECURE_DEFAULTS.includes(secret.toLowerCase())) return true;
  // Check for common weak patterns
  if (/^(password|secret|token|jwt|123456|qwerty|admin|root|test|example|default)$/i.test(secret.trim())) {
    return true;
  }
  return false;
}

if (!JWT_SECRET) {
  console.error("[fatal] JWT_SECRET environment variable is required but not set.");
  console.error("[fatal] Set JWT_SECRET to a cryptographically secure random string (at least 32 characters).");
  process.exit(1);
}

if (isInsecureSecret(JWT_SECRET)) {
  console.error("[fatal] JWT_SECRET is insecure or uses a known weak default.");
  console.error("[fatal] Provide a strong, unique JWT_SECRET (at least 32 random characters).");
  process.exit(1);
}

module.exports = JWT_SECRET;
