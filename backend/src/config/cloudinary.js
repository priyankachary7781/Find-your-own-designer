const cloudinary = require("cloudinary").v2;

const credentials = [
  process.env.CLOUDINARY_CLOUD_NAME,
  process.env.CLOUDINARY_API_KEY,
  process.env.CLOUDINARY_API_SECRET,
];

if (credentials.every(Boolean)) {
  cloudinary.config({
    cloud_name: credentials[0],
    api_key: credentials[1],
    api_secret: credentials[2],
    secure: true,
  });
}

module.exports = cloudinary;