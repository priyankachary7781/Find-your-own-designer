const MAX_FILE_SIZE = 8 * 1024 * 1024;
const MAX_DIMENSION = 4000;
const MIN_DIMENSION = 1;

const ALLOWED_MAGIC_BYTES = {
  jpeg: [0xFF, 0xD8, 0xFF],
  png: [0x89, 0x50, 0x4E, 0x47],
  webp: [0x52, 0x49, 0x46, 0x46],
};

const ALLOWED_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp"]);

function readMagicBytes(buffer) {
  if (!buffer || buffer.length < 12) return null;
  return buffer.slice(0, 12);
}

function detectFormat(buffer) {
  const header = readMagicBytes(buffer);
  if (!header) return null;

  for (const [format, magic] of Object.entries(ALLOWED_MAGIC_BYTES)) {
    let match = true;
    for (let i = 0; i < magic.length; i++) {
      if (header[i] !== magic[i]) {
        match = false;
        break;
      }
    }
    if (match) return format;
  }

  if (header[0] === 0x3C && header[1] === 0x3C) {
    return "svg";
  }

  return null;
}

function getJpegDimensions(buffer) {
  let offset = 2;
  while (offset < buffer.length) {
    const marker = buffer[offset];
    if (marker !== 0xFF) return null;
    const segmentType = buffer[offset + 1];
    if (segmentType === 0xD8 || segmentType === 0xD9) {
      offset += 2;
      continue;
    }
    const segmentLength = buffer.readUInt16BE(offset + 2);
    if (segmentType >= 0xC0 && segmentType <= 0xCF && segmentType !== 0xC4 && segmentType !== 0xC8 && segmentType !== 0xCC) {
      const height = buffer.readUInt16BE(offset + 5);
      const width = buffer.readUInt16BE(offset + 7);
      return { width, height };
    }
    offset += 2 + segmentLength;
  }
  return null;
}

function getPngDimensions(buffer) {
  if (buffer.length < 24) return null;
  const width = buffer.readUInt32BE(16);
  const height = buffer.readUInt32BE(20);
  return { width, height };
}

function getWebpDimensions(buffer) {
  if (buffer.length < 12) return null;
  const riff = buffer.slice(0, 4).toString("ascii");
  if (riff !== "RIFF") return null;
  const webp = buffer.slice(8, 12).toString("ascii");
  if (webp !== "WEBP") return null;

  if (buffer.length < 21) return null;
  const fourcc = buffer.readUInt32LE(12);
  if (fourcc === 0x50565038) {
    const width = buffer.readUInt16LE(14) & 0x3FFF;
    const height = buffer.readUInt16LE(16) & 0x3FFF;
    return { width, height };
  }
  return null;
}

function getDimensions(buffer, format) {
  switch (format) {
    case "jpeg":
      return getJpegDimensions(buffer);
    case "png":
      return getPngDimensions(buffer);
    case "webp":
      return getWebpDimensions(buffer);
    default:
      return null;
  }
}

function validateImageFile(buffer, originalName) {
  const errors = [];

  if (!buffer || buffer.length === 0) {
    errors.push("File is empty");
    return { valid: false, errors, format: null, dimensions: null };
  }

  if (buffer.length > MAX_FILE_SIZE) {
    errors.push(`File exceeds 8 MB size limit`);
    return { valid: false, errors, format: null, dimensions: null };
  }

  const format = detectFormat(buffer);
  if (!format) {
    errors.push("Unsupported or unrecognized file format");
    return { valid: false, errors, format: null, dimensions: null };
  }

  if (format === "svg") {
    errors.push("SVG files are not supported");
    return { valid: false, errors, format: null, dimensions: null };
  }

  const ext = originalName ? originalName.toLowerCase().slice(-4) : "";
  const extMatch = [".jpg", ".jpeg", ".png", ".webp"].includes(ext) || originalName?.toLowerCase().endsWith(".jpg");
  if (!ALLOWED_EXTENSIONS.has(ext) && !extMatch) {
    errors.push(`File extension "${ext}" does not match detected format "${format}"`);
  }

  const dimensions = getDimensions(buffer, format);
  if (!dimensions) {
    errors.push("Could not read image dimensions");
    return { valid: false, errors, format, dimensions: null };
  }

  if (dimensions.width < MIN_DIMENSION || dimensions.height < MIN_DIMENSION) {
    errors.push("Image dimensions are too small");
  }
  if (dimensions.width > MAX_DIMENSION || dimensions.height > MAX_DIMENSION) {
    errors.push(`Image dimensions exceed ${MAX_DIMENSION}x${MAX_DIMENSION} limit`);
  }

  return {
    valid: errors.length === 0,
    errors,
    format,
    dimensions,
    size: buffer.length,
  };
}

module.exports = {
  MAX_FILE_SIZE,
  MAX_DIMENSION,
  validateImageFile,
  detectFormat,
  getDimensions,
};
