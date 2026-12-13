function isImageAsset(value) {
  return (
    value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    typeof value.url === "string"
  );
}

function isStringImage(value) {
  return typeof value === "string" && value.length > 0;
}

function isBase64DataUrl(value) {
  return isStringImage(value) && value.startsWith("data:");
}

function isExternalUrl(value) {
  return isStringImage(value) && value.startsWith("http");
}

function isMockPublicId(publicId) {
  return typeof publicId === "string" && publicId.startsWith("mock/");
}

function toImageUrl(asset) {
  if (isImageAsset(asset)) return asset.url;
  if (isStringImage(asset)) return asset;
  return "";
}

function getPublicId(asset) {
  if (isImageAsset(asset) && asset.publicId) return asset.publicId;
  return null;
}

function isCloudinaryAsset(asset) {
  return isImageAsset(asset) && Boolean(asset.publicId) && !isMockPublicId(asset.publicId);
}

function normalizeImageArray(images) {
  if (!Array.isArray(images)) return [];
  return images.map((img) => (isImageAsset(img) ? img : { url: img || "", publicId: "", format: "", width: 0, height: 0, bytes: 0 }));
}

function extractPublicIds(images) {
  return normalizeImageArray(images)
    .map((img) => img.publicId)
    .filter((id) => id && !isMockPublicId(id));
}

module.exports = {
  isImageAsset,
  isStringImage,
  isBase64DataUrl,
  isExternalUrl,
  isMockPublicId,
  toImageUrl,
  getPublicId,
  isCloudinaryAsset,
  normalizeImageArray,
  extractPublicIds,
};
