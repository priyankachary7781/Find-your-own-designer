const mongoose = require("mongoose");
const TailorProfile = require("../models/TailorProfile");
const User = require("../models/User");
const Review = require("../models/Review");
const { toImageUrl, normalizeImageArray } = require("../utils/imageAsset");

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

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

async function listTailors(req, res, next) {
  try {
    const {
      q,
      search,
      serviceType,
      specialization,
      location,
      latitude,
      longitude,
      radiusKm,
    } = req.query;

    const searchTerm = String(q || search || "").trim();
    const filter = {};

    if (searchTerm) {
      const regex = new RegExp(escapeRegex(searchTerm), "i");
      filter.$or = [
        { businessName: { $regex: regex } },
        { bio: { $regex: regex } },
        { specialization: { $in: [new RegExp(escapeRegex(searchTerm), "i")] } },
        { serviceTypes: { $in: [new RegExp(escapeRegex(searchTerm), "i")] } },
        { location: { $regex: regex } },
      ];
    }

    if (serviceType) {
      filter.serviceTypes = serviceType;
    }
    if (specialization) {
      filter.specialization = specialization;
    }
    if (location) {
      filter.location = new RegExp(escapeRegex(String(location)), "i");
    }

    // Validate coordinates if provided (mirrors mock behavior)
    if (latitude !== undefined || longitude !== undefined) {
      const lat = Number(latitude);
      const lng = Number(longitude);
      if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180) {
        return res.status(400).json({ message: "A valid latitude and longitude are required" });
      }
    }

    const profiles = await TailorProfile.find(filter)
      .populate("user", "name profileImage location")
      .sort({ rating: -1, reviewCount: -1 })
      .limit(100);

    const tailors = profiles.map((profile) => publicTailorProfile(profile, profile.user));

    return res.status(200).json({ tailors });
  } catch (error) {
    return next(error);
  }
}

async function getTailor(req, res, next) {
  try {
    const id = req.params.id;

    // Find tailor profile by profile _id or by associated user _id
    const profile = await TailorProfile.findOne({
      $or: [
        ...(mongoose.Types.ObjectId.isValid(id) ? [{ _id: id }] : []),
        { user: id },
      ],
    }).populate("user", "name profileImage location");

    if (!profile) return res.status(404).json({ message: "Tailor not found" });

    const tailor = publicTailorProfile(profile, profile.user);

    const tailorReviews = await Review.find({ tailor: profile.user })
      .sort({ createdAt: -1 })
      .populate("customer", "name profileImage")
      .exec();

    const reviews = tailorReviews.map((r) => ({
      id: r._id.toString(),
      _id: r._id.toString(),
      customer: r.customer
        ? { id: r.customer._id.toString(), _id: r.customer._id.toString(), name: r.customer.name, profileImage: toImageUrl(r.customer.profileImage) }
        : { id: r.customer, _id: r.customer, name: "Customer", profileImage: "" },
      rating: r.rating,
      comment: r.comment,
      finishedImages: normalizeImageArray(r.finishedImages),
      createdAt: r.createdAt,
    }));

    return res.status(200).json({ tailor, reviews });
  } catch (error) {
    return next(error);
  }
}

module.exports = { listTailors, getTailor };
