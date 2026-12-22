import imagekit from "./imagekit.js";
import sharp from "sharp";
import AppError from "../../shared/errors/AppError.js";
import logger from "../logging/logger.js";
import { addImageCleanupJob } from "../queues/image-cleanup.producer.js";

export const uploadImage = async ({ fileBuffer, fileName, folder }) => {
  if (!fileBuffer || !fileName) {
    throw new AppError("Image file is required", 400);
  }

  try {
    const optimizedBuffer = await sharp(fileBuffer, {
      limitInputPixels: 16_000_000,
    })
      .rotate()
      .resize({
        width: 1200,
        height: 1200,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({
        quality: 80,
        effort: 4,
      })
      .toBuffer();

    const uploadedImage = await imagekit.upload({
      file: optimizedBuffer,
      fileName: `${fileName.replace(/\.[^/.]+$/, "")}.webp`,
      folder,
      useUniqueFileName: true,
    });

    return {
      fileId: uploadedImage.fileId,
      url: uploadedImage.url,
      fileName: uploadedImage.name,
      thumbnailUrl: uploadedImage.thumbnailUrl,
    };
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    throw new AppError("Image upload failed", 502);
  }
};

export const deleteImageDirect = async (fileId) => {
  if (!fileId) return;

  try {
    await imagekit.deleteFile(fileId);
  } catch (error) {
    logger.error("ImageKit deletion failed", {
      fileId,
      message: error.message,
      statusCode: error.statusCode,
      help: error.help,
      name: error.name,
    });

    throw new AppError("Image deletion failed", 502);
  }
};

export const deleteImage = async (fileId) => {
  if (!fileId) return;

  try {
    await deleteImageDirect(fileId);
  } catch {
    try {
      await addImageCleanupJob(fileId);
    } catch {
      throw new AppError(
        "Image deletion failed and cleanup job could not be scheduled",
        502,
      );
    }
  }
};
