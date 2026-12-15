require("dotenv").config();

const { connectDatabase, disconnectDatabase } = require("../src/config/db");
const User = require("../src/models/User");
const TailorProfile = require("../src/models/TailorProfile");

const args = process.argv.slice(2);
const apply = args.includes("--apply");
const positional = args.filter((arg) => arg !== "--apply");
const [emailArg, roleArg] = positional;

function usage() {
  console.error("Usage: node scripts/correctUserRole.js <email> <CUSTOMER|TAILOR> [--apply]");
  console.error("Without --apply the script is a dry run and writes nothing.");
  process.exit(1);
}

if (!emailArg || !["CUSTOMER", "TAILOR"].includes(roleArg)) {
  usage();
}

(async () => {
  await connectDatabase();
  try {
    const email = emailArg.trim().toLowerCase();
    const user = await User.findOne({ email });
    if (!user) {
      console.error(`No user found for ${email}`);
      process.exitCode = 1;
      return;
    }
    console.log(`User ${user._id} (${email}) current role: ${user.role}`);
    if (user.role === roleArg) {
      console.log("Role already matches target; nothing to do.");
      return;
    }
    console.log(`Planned change: ${user.role} -> ${roleArg}`);
    if (!apply) {
      console.log("Dry run only. Re-run with --apply to persist.");
      return;
    }
    user.role = roleArg;
    await user.save();
    if (roleArg === "TAILOR") {
      const existing = await TailorProfile.findOne({ user: user._id });
      if (!existing) {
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
        console.log("Created missing TailorProfile.");
      }
    }
    console.log(`Role updated to ${roleArg} for ${email}.`);
  } finally {
    await disconnectDatabase();
  }
})().catch((error) => {
  console.error("[correctUserRole] Failed:", error.message);
  process.exit(1);
});
