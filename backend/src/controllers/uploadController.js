const { uploadImage, deleteImage, isConfigured } = require("../services/cloudinaryService");
const { validateImageFile } = require("../utils/imageValidation");
const { isCloudinaryAsset, extractPublicIds, toImageUrl } = require("../utils/imageAsset");
const User = require("../models/User");
const TailorProfile = require("../models/TailorProfile");
const OrderRequest = require("../models/OrderRequest");
const Review = require("../models/Review");

async function upload(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "An image file is required" });
    }

    if (!isConfigured) {
      return res.status(503).json({
        message: "Cloudinary is not configured. Image uploads are temporarily unavailable.",
      });
    }

    const validation = validateImageFile(req.file.buffer, req.file.originalname);
    if (!validation.valid) {
      return res.status(400).json({ message: validation.errors.join("; ") });
    }

    const result = await uploadImage(req.file.buffer, {
      folder: `find-your-own-designer/${req.user.role.toLowerCase()}`,
    });

    return res.status(201).json({
      url: result.secure_url,
      publicId: result.public_id,
      format: result.format,
      width: result.width,
      height: result.height,
      bytes: result.bytes,
    });
  } catch (error) {
    return next(error);
  }
}

async function findReferencingDocuments(publicId, requestingUserId) {
  const references = [];

  const users = await User.find({
    profileImage: { $in: [publicId, { url: publicId }] },
  }).select("_id role profileImage");
  for (const user of users) {
    if (user._id.toString() === requestingUserId) {
      references.push({ model: "User", id: user._id, field: "profileImage", ownerId: user._id.toString() });
    }
  }

  const profiles = await TailorProfile.find({
    "portfolioImages.publicId": publicId,
  }).populate("user", "_id");
  for (const profile of profiles) {
    const ownerId = profile.user ? profile.user._id.toString() : profile.user;
    if (ownerId === requestingUserId) {
      references.push({ model: "TailorProfile", id: profile._id, field: "portfolioImages", ownerId });
    }
  }

  const orders = await OrderRequest.find({
    "referenceImages.publicId": publicId,
  }).select("customer tailor");
  for (const order of orders) {
    if (order.customer.toString() === requestingUserId || order.tailor.toString() === requestingUserId) {
      references.push({ model: "OrderRequest", id: order._id, field: "referenceImages", ownerId: requestingUserId });
    }
  }

  const reviews = await Review.find({
    "finishedImages.publicId": publicId,
  }).select("customer tailor");
  for (const review of reviews) {
    if (review.customer.toString() === requestingUserId || review.tailor.toString() === requestingUserId) {
      references.push({ model: "Review", id: review._id, field: "finishedImages", ownerId: requestingUserId });
    }
  }

  return references;
}

async function countAllReferences(publicId) {
  let count = 0;

  const userCount = await User.countDocuments({
    profileImage: { $in: [publicId, { url: publicId }] },
  });
  count += userCount;

  const profileCount = await TailorProfile.countDocuments({
    "portfolioImages.publicId": publicId,
  });
  count += profileCount;

  const orderCount = await OrderRequest.countDocuments({
    "referenceImages.publicId": publicId,
  });
  count += orderCount;

  const reviewCount = await Review.countDocuments({
    "finishedImages.publicId": publicId,
  });
  count += reviewCount;

  return count;
}

async function removePublicIdFromDocuments(publicId, references) {
  for (const ref of references) {
    if (ref.model === "User") {
      await User.updateOne({ _id: ref.id }, { $set: { profileImage: "" } });
    } else if (ref.model === "TailorProfile") {
      await TailorProfile.updateOne(
        { _id: ref.id },
        { $pull: { portfolioImages: { publicId } } }
      );
    } else if (ref.model === "OrderRequest") {
      await OrderRequest.updateOne(
        { _id: ref.id },
        { $pull: { referenceImages: { publicId } } }
      );
    } else if (ref.model === "Review") {
      await Review.updateOne(
        { _id: ref.id },
        { $pull: { finishedImages: { publicId } } }
      );
    }
  }
}

async function destroyImage(req, res, next) {
  try {
    const { publicId } = req.body;

    if (!publicId || typeof publicId !== "string") {
      return res.status(400).json({ message: "publicId is required" });
    }

    if (!isCloudinaryAsset({ publicId, url: "" })) {
      return res.status(400).json({ message: "Only Cloudinary assets can be deleted" });
    }

    if (!isConfigured) {
      return res.status(503).json({
        message: "Cloudinary is not configured. Image deletion is temporarily unavailable.",
      });
    }

    const requestingUserId = req.user.id;

    const references = await findReferencingDocuments(publicId, requestingUserId);

    if (references.length === 0) {
      return res.status(403).json({ message: "You do not own this image or it is not referenced in your records" });
    }

    const totalReferences = await countAllReferences(publicId);

    await removePublicIdFromDocuments(publicId, references);

    let cloudinaryResult = null;
    if (totalReferences === references.length) {
      try {
        cloudinaryResult = await deleteImage(publicId);
        if (cloudinaryResult.result === "not_found") {
          cloudinaryResult = { result: "not_found", note: "Asset already removed from Cloudinary" };
        }
      } catch (cloudinaryError) {
        console.error("[cloudinary] Deletion failed for publicId:", publicId, "Error:", cloudinaryError.message);
        return res.status(200).json({
          message: "Database updated but Cloudinary deletion failed. Retry may be needed.",
          publicId,
          cloudinaryError: cloudinaryError.message,
        });
      }
    } else {
      cloudinaryResult = { result: "retained", reason: `Still referenced by ${totalReferences - references.length} other record(s)` };
    }

    return res.status(200).json({
      message: "Image deleted successfully",
      publicId,
      cloudinary: cloudinaryResult,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { upload, destroyImage };
