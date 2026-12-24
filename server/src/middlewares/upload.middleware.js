import multer from "multer";
import sharp from "sharp";
import { fileTypeFromBuffer } from "file-type";
import AppError from "../shared/errors/AppError.js";

const allowedMimeTypes = ["image/jpeg", "image/png", "image/webp"];

const MAX_IMAGE_WIDTH = 4096;
const MAX_IMAGE_HEIGHT = 4096;
const MAX_IMAGE_PIXELS = 16_000_000;
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 10,
  },
  fileFilter: (req, file, callback) => {
    if (!allowedMimeTypes.includes(file.mimetype)) {
      return callback(
        new AppError("Only JPEG, PNG and WebP images are allowed", 400),
      );
    }

    callback(null, true);
  },
});

const validateImageFile = async (file) => {
  const detectedType = await fileTypeFromBuffer(file.buffer);

  if (
    !detectedType ||
    !allowedMimeTypes.includes(detectedType.mime) ||
    detectedType.mime !== file.mimetype
  ) {
    throw new AppError("Invalid image file content", 400);
  }

  const metadata = await sharp(file.buffer, {
    limitInputPixels: MAX_IMAGE_PIXELS,
  }).metadata();

  if (!metadata.width || !metadata.height) {
    throw new AppError("Invalid image dimensions", 400);
  }

  if (
    metadata.width > MAX_IMAGE_WIDTH ||
    metadata.height > MAX_IMAGE_HEIGHT ||
    metadata.width * metadata.height > MAX_IMAGE_PIXELS
  ) {
    throw new AppError(
      "Image dimensions must not exceed 4096x4096 pixels or 16 megapixels",
      400,
    );
  }
};

const validateProfilePhoto = async (req, res, next) => {
  try {
    if (!req.file) {
      throw new AppError("Profile photo is required", 400);
    }

    await validateImageFile(req.file);
    next();
  } catch (error) {
    next(
      error instanceof AppError
        ? error
        : new AppError("Invalid or unsupported image file", 400),
    );
  }
};

const validateProductImages = async (req, res, next) => {
  try {
    if (!req.files?.length) {
      throw new AppError("At least one product image is required", 400);
    }

    if (req.files.length > 10) {
      throw new AppError("Maximum 10 product images are allowed", 400);
    }

    for (const file of req.files) {
      await validateImageFile(file);
    }

    next();
  } catch (error) {
    next(
      error instanceof AppError
        ? error
        : new AppError("Invalid or unsupported image file", 400),
    );
  }
};

export const uploadProfilePhoto = [
  upload.single("profilePhoto"),
  validateProfilePhoto,
];

export const uploadProductImages = [
  upload.array("images", 10),
  validateProductImages,
];
