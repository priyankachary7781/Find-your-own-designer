// TODO: Replace with database persistence (Mongoose TailorProfile / User / Review models)
const store = require("../mock/store");

const { users, tailorProfiles, reviews, publicTailorProfile } = store;

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function matchSearch(profile, searchTerm) {
  if (!searchTerm) return true;
  const term = searchTerm.toLowerCase();
  return (
    (profile.businessName || "").toLowerCase().includes(term) ||
    (profile.bio || "").toLowerCase().includes(term) ||
    (profile.specialization || []).some((s) => s.toLowerCase().includes(term)) ||
    (profile.serviceTypes || []).some((s) => s.toLowerCase().includes(term)) ||
    (profile.location || "").toLowerCase().includes(term)
  );
}

function populateProfile(profile) {
  const user = users.find((u) => u.id === profile.user) || users.find((u) => u.id === profile._id);
  return {
    ...publicTailorProfile(profile),
    user: user
      ? {
          id: user.id,
          _id: user._id,
          name: user.name,
          profileImage: user.profileImage || "",
          location: user.location || "",
        }
      : { id: profile.user, _id: profile.user, name: "", profileImage: "", location: "" },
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
    let results = tailorProfiles.filter((profile) => matchSearch(profile, searchTerm));

    if (serviceType) {
      const regex = new RegExp(`^${escapeRegex(String(serviceType))}$`, "i");
      results = results.filter((p) => (p.serviceTypes || []).some((s) => regex.test(s)));
    }
    if (specialization) {
      const regex = new RegExp(escapeRegex(String(specialization)), "i");
      results = results.filter((p) => (p.specialization || []).some((s) => regex.test(s)));
    }
    if (location) {
      const regex = new RegExp(escapeRegex(String(location)), "i");
      results = results.filter((p) => regex.test(p.location || ""));
    }

    // Simple radius filter: include all when coordinates are provided (mock data is limited)
    if (latitude !== undefined || longitude !== undefined) {
      const lat = Number(latitude);
      const lng = Number(longitude);
      if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180) {
        return res.status(400).json({ message: "A valid latitude and longitude are required" });
      }
    }

    const tailors = results
      .map((profile) => populateProfile(profile))
      .sort((a, b) => (b.rating || 0) - (a.rating || 0) || (b.reviewCount || 0) - (a.reviewCount || 0))
      .slice(0, 100);

    return res.status(200).json({ tailors });
  } catch (error) {
    return next(error);
  }
}

async function getTailor(req, res, next) {
  try {
    const id = req.params.id;
    const profile = tailorProfiles.find((p) => p.id === id || p._id === id || p.user === id);
    if (!profile) return res.status(404).json({ message: "Tailor not found" });

    const tailor = populateProfile(profile);

    const tailorReviews = reviews
      .filter((r) => r.tailor === profile.user)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map((r) => {
        const customer = users.find((u) => u.id === r.customer);
        return {
          ...r,
          id: r.id,
          _id: r._id,
          customer: customer
            ? { id: customer.id, _id: customer._id, name: customer.name, profileImage: customer.profileImage || "" }
            : { id: r.customer, _id: r.customer, name: "Customer", profileImage: "" },
        };
      });

    return res.status(200).json({ tailor, reviews: tailorReviews });
  } catch (error) {
    return next(error);
  }
}

module.exports = { listTailors, getTailor };
