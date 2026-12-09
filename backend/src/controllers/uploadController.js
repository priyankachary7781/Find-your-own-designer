// TODO: Replace with database persistence (Cloudinary image upload)
const { uploadImage } = require("../services/cloudinaryService");

async function upload(req, res, next) {
  try {
    if (!req.file) return res.status(400).json({ message: "An image file is required" });

    // Cloudinary credentials are optional in mock mode. When absent, return a
    // placeholder URL so the dashboards can render uploaded images end-to-end.
    if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
      const mockUrl = `data:${req.file.mimetype};base64,${req.file.buffer.toString("base64")}`;
      return res.status(201).json({
        url: mockUrl,
        publicId: `mock/${Date.now()}`,
        format: req.file.mimetype.split("/")[1] || "png",
        bytes: req.file.buffer.length,
      });
    }

    const result = await uploadImage(req.file.buffer, {
      folder: `find-your-own-designer/${req.user.role.toLowerCase()}`,
    });
    return res.status(201).json({
      url: result.secure_url,
      publicId: result.public_id,
      format: result.format,
      bytes: result.bytes,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { upload };
