// utils/imageManagementHelper.js
import { deleteImageFromR2 } from "./uploadImageR2.js";

/**
 * Delete multiple images from R2
 * @param {Array} imageKeys - Array of image keys to delete
 */
export const deleteMultipleImagesFromR2 = async (imageKeys) => {
  if (!imageKeys || !Array.isArray(imageKeys)) return;
  
  const deletePromises = imageKeys.map(key => 
    deleteImageFromR2(key).catch(error => {
      console.error(`Failed to delete image ${key}:`, error);
      return null;
    })
  );
  
  await Promise.all(deletePromises);
};

/**
 * Clean up orphaned images (if needed)
 * @param {Array} currentImageKeys - Current valid image keys
 * @param {Array} previousImageKeys - Previous image keys
 */
export const cleanupOrphanedImages = async (currentImageKeys, previousImageKeys) => {
  const orphanedKeys = previousImageKeys.filter(key => !currentImageKeys.includes(key));
  
  if (orphanedKeys.length > 0) {
    console.log(`Cleaning up ${orphanedKeys.length} orphaned images`);
    await deleteMultipleImagesFromR2(orphanedKeys);
  }
};