const User = require("../models/User");
const TailorProfile = require("../models/TailorProfile");
const { deleteImage, isConfigured } = require("../services/cloudinaryService");
const { toImageUrl, normalizeImageArray, getPublicId } = require("../utils/imageAsset");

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
    profileImage: toImageUrl(user.profileImage),
    startingPrice: user.startingPrice || 0,
  };
}

function publicTailorProfile(profile, user) {
  return {
    id: profile._id.toString(),
    _id: profile._id.toString(),
    user: user
      ? {
          id: user._id.toString(),
          _id: user._id.toString(),
          name: user.name,
          profileImage: toImageUrl(user.profileImage),
          location: user.location || "",
        }
      : { id: profile.user, _id: profile.user, name: "", profileImage: "", location: "" },
    businessName: profile.businessName || "",
    bio: profile.bio || "",
    specialization: profile.specialization || [],
    serviceTypes: profile.serviceTypes || [],
    location: profile.location || "",
    coordinates: profile.coordinates,
    startingPrice: profile.startingPrice || 0,
    priceRange: profile.priceRange || {},
    portfolioImages: normalizeImageArray(profile.portfolioImages),
    rating: profile.rating || 0,
    reviewCount: profile.reviewCount || 0,
    verificationStatus: profile.verificationStatus || "PENDING",
    blockedDates: profile.blockedDates || [],
    maxDailyOrders: profile.maxDailyOrders || 4,
  };
}

async function getCurrentProfile(req, res, next) {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    let tailorProfile = null;
    if (user.role === "TAILOR") {
      const profile = await TailorProfile.findOne({ user: user._id });
      if (profile) {
        tailorProfile = publicTailorProfile(profile, user);
      }
    }

    return res.status(200).json({
      user: publicUser(user),
      tailorProfile,
    });
  } catch (error) {
    return next(error);
  }
}

async function updateCurrentProfile(req, res, next) {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    const { name, phone, location, bio, profileImage } = req.body;
    const oldProfileImage = user.profileImage;

    // Compare images by Cloudinary publicId / normalized URL, never by raw
    // value identity: clients may echo back the URL string of the stored
    // asset object, which must be treated as "unchanged" (no deletion).
    const oldPublicId = getPublicId(oldProfileImage);
    const incomingPublicId = getPublicId(profileImage);
    const oldImageUrl = toImageUrl(oldProfileImage);
    const incomingImageUrl = toImageUrl(profileImage);
    const profileImageUnchanged =
      profileImage !== undefined &&
      ((oldPublicId && incomingPublicId && oldPublicId === incomingPublicId) ||
        (!!oldImageUrl && oldImageUrl === incomingImageUrl));
    const profileImageReplaced = profileImage !== undefined && !profileImageUnchanged;

    if (name !== undefined) user.name = name.trim();
    if (phone !== undefined) user.phone = phone;
    if (location !== undefined) user.location = location;
    if (bio !== undefined && user.role !== "TAILOR") user.bio = bio;
    if (profileImageReplaced) user.profileImage = profileImage;
    await user.save();

    if (profileImageReplaced && oldPublicId && oldPublicId !== incomingPublicId && isConfigured) {
      try {
        await deleteImage(oldPublicId);
      } catch (deleteError) {
        console.error("[profile] Failed to delete old profile image from Cloudinary:", oldPublicId, deleteError.message);
      }
    }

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

      let profile = await TailorProfile.findOne({ user: user._id });
      if (!profile) {
        profile = await TailorProfile.create({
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
      Object.assign(profile, updates);
      await profile.save();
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
