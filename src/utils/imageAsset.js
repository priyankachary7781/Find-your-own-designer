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

export function toImageUrl(asset) {
  if (isImageAsset(asset)) return asset.url;
  if (isStringImage(asset)) return asset;
  return "";
}

export function getPublicId(asset) {
  if (isImageAsset(asset) && asset.publicId) return asset.publicId;
  return null;
}

export function isCloudinaryAsset(asset) {
  return isImageAsset(asset) && Boolean(asset.publicId) && !String(asset.publicId).startsWith("mock/");
}

export function normalizeImageArray(images) {
  if (!Array.isArray(images)) return [];
  return images.map((img) =>
    isImageAsset(img)
      ? img
      : { url: img || "", publicId: "", format: "", width: 0, height: 0, bytes: 0 }
  );
}

export function extractPublicIds(images) {
  return normalizeImageArray(images)
    .map((img) => img.publicId)
    .filter((id) => id && !String(id).startsWith("mock/"));
}
