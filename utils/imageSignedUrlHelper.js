// utils/imageSignedUrlHelper.js
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { r2 } from "../config/r2.js";

/**
 * Generate signed URL for R2 image
 * @param {string} key - R2 image key
 * @param {number} expiresIn - Expiration in seconds (default: 1 hour)
 * @returns {string} - Signed URL
 */
export const generateImageSignedUrl = async (key, expiresIn = 3600) => {
  try {
    if (!key) return null;
    
    const command = new GetObjectCommand({
      Bucket: process.env.R2_BUCKET,
      Key: key,
    });

    return await getSignedUrl(r2, command, { expiresIn });
  } catch (error) {
    console.error('Error generating signed URL for image:', error);
    return null;
  }
};

/**
 * Attach signed URLs specifically to product images
 * @param {Array} images - Array of image objects
 * @returns {Array} - Images with signed URLs
 */
export const attachSignedUrlsToImages = async (images) => {
  if (!images || !Array.isArray(images)) return images;

  const imagesWithUrls = await Promise.all(
    images.map(async (image) => {
      if (image.key) {
        const signedUrl = await generateImageSignedUrl(image.key, 3600);
        return {
          ...image,
          signedUrl: signedUrl || image.url
        };
      }
      return image;
    })
  );

  return imagesWithUrls;
};

/**
 * Attach signed URLs to entire product (images only)
 * @param {Object} product - Product object
 * @returns {Object} - Product with image signed URLs
 */
export const attachImageSignedUrls = async (product) => {
  try {
    const productCopy = { ...product };
    
    // Handle image array signed URLs
    if (productCopy.image && Array.isArray(productCopy.image)) {
      productCopy.image = await attachSignedUrlsToImages(productCopy.image);
    }

    return productCopy;
  } catch (error) {
    console.error('Error attaching image signed URLs:', error);
    return product;
  }
};