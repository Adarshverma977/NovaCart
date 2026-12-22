import multer from "multer";
import sharp from "sharp";
import { fileTypeFromBuffer } from "file-type";
import AppError from "../shared/errors/AppError.js";

const allowedMimeTypes = ["image/jpeg", "image/png", "image/webp"];

const MAX_IMAGE_WIDTH = 4096;
const MAX_IMAGE_HEIGHT = 4096;
const MAX_IMAGE_PIXELS = 16_000_000;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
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

const validateImageContent = async (req, res, next) => {
  try {
    if (!req.file) {
      throw new AppError("Profile photo is required", 400);
    }

    const detectedType = await fileTypeFromBuffer(req.file.buffer);

    if (
      !detectedType ||
      !allowedMimeTypes.includes(detectedType.mime) ||
      detectedType.mime !== req.file.mimetype
    ) {
      throw new AppError("Invalid image file content", 400);
    }

    const metadata = await sharp(req.file.buffer, {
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

    next();
  } catch (error) {
    if (error instanceof AppError) {
      return next(error);
    }

    next(new AppError("Invalid or unsupported image file", 400));
  }
};

export const uploadProfilePhoto = [
  upload.single("profilePhoto"),
  validateImageContent,
];
