const { cloudinary, isConfigured, requireConfigured } = require("../config/cloudinary");

function uploadImage(buffer, options = {}) {
  requireConfigured();

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: "find-your-own-designer", resource_type: "image", ...options },
      (error, result) => {
        if (error) return reject(error);
        return resolve(result);
      }
    );
    stream.end(buffer);
  });
}

async function deleteImage(publicId, options = {}) {
  requireConfigured();

  if (!publicId || typeof publicId !== "string") {
    const error = new Error("publicId is required to delete a Cloudinary asset");
    error.code = "MISSING_PUBLIC_ID";
    error.status = 400;
    throw error;
  }

  // Never delete mock or Base64 public IDs
  if (publicId.startsWith("mock/")) {
    return { result: "skipped", reason: "mock asset" };
  }

  return cloudinary.uploader.destroy(publicId, { resource_type: "image", ...options });
}

module.exports = { uploadImage, deleteImage, isConfigured, requireConfigured };
