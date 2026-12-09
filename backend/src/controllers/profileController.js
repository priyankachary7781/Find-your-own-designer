// TODO: Replace with database persistence (Mongoose User / TailorProfile models)
const store = require("../mock/store");

const { users, tailorProfiles, generateId, publicUser, publicTailorProfile, nowIso } = store;

async function getCurrentProfile(req, res, next) {
  try {
    const user = users.find((u) => u.id === req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    const tailorProfile = user.role === "TAILOR"
      ? tailorProfiles.find((p) => p.user === user._id) || null
      : null;

    return res.status(200).json({
      user: publicUser(user),
      tailorProfile: tailorProfile ? publicTailorProfile(tailorProfile, user) : null,
    });
  } catch (error) {
    return next(error);
  }
}

async function updateCurrentProfile(req, res, next) {
  try {
    const user = users.find((u) => u.id === req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    const { name, phone, location, bio, profileImage } = req.body;
    if (name !== undefined) user.name = name;
    if (phone !== undefined) user.phone = phone;
    if (location !== undefined) user.location = location;
    if (bio !== undefined && user.role !== "TAILOR") user.bio = bio;
    if (profileImage !== undefined) user.profileImage = profileImage;

    let tailorProfile = null;
    if (user.role === "TAILOR") {
      const fields = [
        "businessName",
        "bio",
        "specialization",
        "serviceTypes",
        "location",
        "coordinates",
        "startingPrice",
        "priceRange",
        "portfolioImages",
        "blockedDates",
        "maxDailyOrders",
      ];
      const updates = Object.fromEntries(
        fields.filter((field) => req.body[field] !== undefined)
          .map((field) => [field, req.body[field]])
      );

      let profile = tailorProfiles.find((p) => p.user === user._id);
      if (!profile) {
        const profileId = generateId();
        profile = {
          id: profileId,
          _id: profileId,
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
          createdAt: nowIso(),
        };
        tailorProfiles.push(profile);
      }
      Object.assign(profile, updates);
      tailorProfile = publicTailorProfile(profile, user);
    }

    return res.status(200).json({
      user: publicUser(user),
      tailorProfile,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { getCurrentProfile, updateCurrentProfile };
