// TODO: Replace with database persistence (Mongoose models + MongoDB)
const bcrypt = require("bcryptjs");

const passwordRounds = 12;

function generateId() {
  return `mock_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

function nowIso() {
  return new Date().toISOString();
}

function addDaysIso(isoString, days) {
  const date = new Date(isoString);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString();
}

// ---------------------------------------------------------------------------
// Seed data
// ---------------------------------------------------------------------------

const customerPasswordHash = bcrypt.hashSync("password123", passwordRounds);
const tailorPasswordHash = bcrypt.hashSync("password123", passwordRounds);

const users = [
  {
    id: "mock_user_customer_1",
    _id: "mock_user_customer_1",
    name: "Priya Sharma",
    email: "customer@example.com",
    passwordHash: customerPasswordHash,
    phone: "+91 98765 43210",
    location: "Mumbai, India",
    bio: "I love structured couture, soft drapes, and statement bridal details with a modern edge.",
    role: "CUSTOMER",
    profileImage: "",
    createdAt: nowIso(),
  },
  {
    id: "mock_user_tailor_1",
    _id: "mock_user_tailor_1",
    name: "Tanvi Mehra",
    email: "tailor@example.com",
    passwordHash: tailorPasswordHash,
    phone: "+91 91234 56789",
    location: "Delhi, India",
    bio: "Bridal and evening wear specialist with 10+ years of custom tailoring experience.",
    role: "TAILOR",
    profileImage: "",
    createdAt: nowIso(),
  },
];

const base = "https://images.unsplash.com/photo-";
const portfolioImages = [
  `${base}1521572163474-6864f9cf17ab?auto=format&fit=crop&w=800&q=80`,
  `${base}1512436991641-6745cdb1723f?auto=format&fit=crop&w=800&q=80`,
  `${base}1489987707025-afc232f7ea0f?auto=format&fit=crop&w=800&q=80`,
];

const tailorProfiles = [
  {
    id: "mock_profile_tailor_1",
    _id: "mock_profile_tailor_1",
    user: "mock_user_tailor_1",
    businessName: "Riya Designs",
    bio: "Bridal and evening wear specialist with 10+ years of custom tailoring experience.",
    specialization: ["Bridal", "Evening Wear", "Saree"],
    serviceTypes: ["Stitching", "Alterations", "Custom Draping"],
    location: "Delhi, India",
    coordinates: { type: "Point", coordinates: [77.1025, 28.6139] },
    startingPrice: 1500,
    priceRange: { min: 1500, max: 25000 },
    portfolioImages,
    rating: 4.8,
    reviewCount: 12,
    verificationStatus: "VERIFIED",
    blockedDates: [],
    maxDailyOrders: 4,
    createdAt: nowIso(),
  },
];

const today = new Date();
const todayIso = today.toISOString();
const future = (days) => addDaysIso(todayIso, days);

const orders = [
  {
    id: "mock_order_1",
    _id: "mock_order_1",
    customer: "mock_user_customer_1",
    tailor: "mock_user_tailor_1",
    dressType: "Bridal Lehenga",
    description: "Heavy embroidered bridal lehenga in maroon and gold.",
    fabricDetails: "Silk with zardozi border",
    fabricProvided: false,
    referenceImages: [],
    targetDeliveryDate: future(30),
    trialDate: future(25),
    status: "PENDING",
    tailorResponse: {},
    createdAt: addDaysIso(todayIso, -10),
    updatedAt: addDaysIso(todayIso, -10),
  },
  {
    id: "mock_order_2",
    _id: "mock_order_2",
    customer: "mock_user_customer_1",
    tailor: "mock_user_tailor_1",
    dressType: "Silk Saree",
    description: "Pure silk festive saree with contrast blouse.",
    fabricDetails: "Silk",
    fabricProvided: true,
    referenceImages: [portfolioImages[0]],
    targetDeliveryDate: future(15),
    trialDate: null,
    status: "ACCEPTED",
    tailorResponse: {
      message: "Accepted. Fabric sourced and cutting starts this week.",
      quotedPrice: 18000,
      estimatedDeliveryDate: future(15),
      respondedAt: addDaysIso(todayIso, -5),
    },
    createdAt: addDaysIso(todayIso, -8),
    updatedAt: addDaysIso(todayIso, -5),
  },
  {
    id: "mock_order_3",
    _id: "mock_order_3",
    customer: "mock_user_customer_1",
    tailor: "mock_user_tailor_1",
    dressType: "Evening Gown",
    description: "Floor-length evening gown with beadwork.",
    fabricDetails: "Chiffon lining with satin overlay",
    fabricProvided: false,
    referenceImages: [],
    targetDeliveryDate: future(20),
    trialDate: future(12),
    status: "IN_PROGRESS",
    tailorResponse: {
      message: "Stitching in progress, fitting trial scheduled.",
      quotedPrice: 22000,
      estimatedDeliveryDate: future(20),
      respondedAt: addDaysIso(todayIso, -3),
    },
    createdAt: addDaysIso(todayIso, -6),
    updatedAt: addDaysIso(todayIso, -3),
  },
  {
    id: "mock_order_4",
    _id: "mock_order_4",
    customer: "mock_user_customer_1",
    tailor: "mock_user_tailor_1",
    dressType: "Anarkali Dress",
    description: "Cotton anarkali set for festive wear.",
    fabricDetails: "Cotton cambric",
    fabricProvided: true,
    referenceImages: [portfolioImages[1]],
    targetDeliveryDate: future(10),
    trialDate: null,
    status: "READY_FOR_DELIVERY",
    tailorResponse: {
      message: "Stitched and ready for delivery.",
      quotedPrice: 12000,
      estimatedDeliveryDate: future(10),
      respondedAt: addDaysIso(todayIso, -2),
    },
    createdAt: addDaysIso(todayIso, -4),
    updatedAt: addDaysIso(todayIso, -2),
  },
  {
    id: "mock_order_5",
    _id: "mock_order_5",
    customer: "mock_user_customer_1",
    tailor: "mock_user_tailor_1",
    dressType: "Kurta Set",
    description: "Nehru jacket kurta set for a wedding.",
    fabricDetails: "Silk blend",
    fabricProvided: false,
    referenceImages: [],
    targetDeliveryDate: addDaysIso(todayIso, -5),
    trialDate: null,
    status: "COMPLETED",
    tailorResponse: {
      message: "Delivered and approved by customer.",
      quotedPrice: 14000,
      estimatedDeliveryDate: addDaysIso(todayIso, -5),
      respondedAt: addDaysIso(todayIso, -7),
    },
    createdAt: addDaysIso(todayIso, -15),
    updatedAt: addDaysIso(todayIso, -5),
  },
];

const reviews = [];

// ---------------------------------------------------------------------------
// In-memory store API
// ---------------------------------------------------------------------------

function hashPassword(password) {
  return bcrypt.hashSync(password, passwordRounds);
}

function comparePassword(plain, hash) {
  return bcrypt.compareSync(plain, hash);
}

function publicUser(user) {
  return {
    id: user.id,
    _id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone || "",
    location: user.location || "",
    bio: user.bio || "",
    role: user.role,
    profileImage: user.profileImage || "",
  };
}

function publicTailorProfile(profile, user) {
  return {
    id: profile.id,
    _id: profile._id,
    user: user || { id: profile.user, _id: profile.user },
    businessName: profile.businessName || "",
    bio: profile.bio || "",
    specialization: profile.specialization || [],
    serviceTypes: profile.serviceTypes || [],
    location: profile.location || "",
    coordinates: profile.coordinates,
    startingPrice: profile.startingPrice || 0,
    priceRange: profile.priceRange || {},
    portfolioImages: profile.portfolioImages || [],
    rating: profile.rating || 0,
    reviewCount: profile.reviewCount || 0,
    verificationStatus: profile.verificationStatus || "PENDING",
    blockedDates: profile.blockedDates || [],
    maxDailyOrders: profile.maxDailyOrders || 4,
  };
}

function populateOrder(order) {
  const customer = users.find((u) => u.id === order.customer);
  const tailor = users.find((u) => u.id === order.tailor);
  return {
    ...order,
    customer: customer
      ? { id: customer.id, _id: customer._id, name: customer.name, profileImage: customer.profileImage }
      : null,
    tailor: tailor
      ? { id: tailor.id, _id: tailor._id, name: tailor.name, profileImage: tailor.profileImage }
      : null,
  };
}

module.exports = {
  users,
  tailorProfiles,
  orders,
  reviews,
  generateId,
  nowIso,
  hashPassword,
  comparePassword,
  publicUser,
  publicTailorProfile,
  populateOrder,
};
