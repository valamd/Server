// utils/uploadImageR2.js
import { r2 } from "../config/r2.js";
import { PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { v4 as uuidv4 } from "uuid";

/**
 * Upload image buffer to Cloudflare R2
 * @param {Object} imageFile - Multer file object
 * @returns {Object} - Image metadata with key and URL
 */
export const uploadImageToR2 = async (imageFile) => {
  try {
    const fileExtension = imageFile.originalname.split('.').pop();
    const key = `images/${uuidv4()}-${Date.now()}.${fileExtension}`;
    
    const uploadParams = {
      Bucket: process.env.R2_BUCKET,
      Key: key,
      Body: imageFile.buffer,
      ContentType: imageFile.mimetype,
      CacheControl: 'public, max-age=31536000',
    };

    const command = new PutObjectCommand(uploadParams);
    await r2.send(command);

    // Construct the public URL (for reference)
    const publicUrl = `${process.env.R2_PUBLIC_URL || process.env.R2_ENDPOINT}/${process.env.R2_BUCKET}/${key}`;

    return {
      key,
      url: publicUrl,
      originalName: imageFile.originalname,
      size: imageFile.size,
      mimeType: imageFile.mimetype,
      uploadedAt: new Date()
    };
  } catch (error) {
    console.error('Error uploading image to R2:', error);
    throw new Error(`Failed to upload image: ${error.message}`);
  }
};

/**
 * Delete image from R2
 * @param {string} key - The R2 object key
 */
export const deleteImageFromR2 = async (key) => {
  try {
    const command = new DeleteObjectCommand({
      Bucket: process.env.R2_BUCKET,
      Key: key,
    });
    await r2.send(command);
  } catch (error) {
    console.error('Error deleting image from R2:', error);
    throw new Error(`Failed to delete image: ${error.message}`);
  }
};

export default uploadImageToR2  