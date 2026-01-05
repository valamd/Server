


 import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { r2 } from "../config/r2.js";

// Helper to attach signed URL to a single image object
export const attachSignedUrlToImage = async (imageObj) => {
  if (!imageObj || !imageObj.public_id) return imageObj;
  
  try {
    const command = new GetObjectCommand({
      Bucket: process.env.R2_BUCKET,
      Key: imageObj.public_id,
    });
    
    const signedUrl = await getSignedUrl(r2, command, { expiresIn: 3600 }); // 1 hour expiry
    
    return {
      ...imageObj,
      url: signedUrl,
      secure_url: signedUrl // Maintaining similar structure to Cloudinary
    };
  } catch (error) {
    console.error("Error generating signed URL for image:", error);
    return imageObj;
  }
};

// Helper to attach signed URLs to multiple images in an array
export const attachSignedUrlsToImages = async (imagesArray) => {
  if (!Array.isArray(imagesArray)) return imagesArray;
  
  return Promise.all(
    imagesArray.map(async (image) => {
      if (typeof image === 'string') {
        // If it's just a string key, convert to object
        const command = new GetObjectCommand({
          Bucket: process.env.R2_BUCKET,
          Key: image,
        });
        
        const signedUrl = await getSignedUrl(r2, command, { expiresIn: 3600 });
        
        return {
          public_id: image,
          secure_url: signedUrl,
          url: signedUrl
        };
      }
      return await attachSignedUrlToImage(image);
    })
  );
}; 