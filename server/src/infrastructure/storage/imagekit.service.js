import imagekit from "./imagekit.js";
import AppError from "../../shared/errors/AppError.js";

export const uploadImage = async ({ fileBuffer, fileName, folder }) => {
  if (!fileBuffer || !fileName) {
    throw new AppError("Image file is required", 400);
  }

  try {
    const uploadedImage = await imagekit.upload({
      file: fileBuffer,
      fileName,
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
    throw new AppError("Image upload failed", 502);
  }
};

export const deleteImage = async (fileId) => {
  if (!fileId) return;

  try {
    await imagekit.deleteFile(fileId);
  } catch (error) {
    throw new AppError("Image deletion failed", 502);
  }
};
