import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { r2 } from "../config/r2.js";

/**
 * @param {Object} product - Mongoose doc or plain object
 * @returns {Object} - Product with signed URLs
 */
export async function attachSignedUrl(product) {
  const plainProduct = product.toObject?.() || product;

  // 🔹 Signed URL for main 3D model
  let signedModelUrl = null;
  if (plainProduct.model?.fileKey) {
    const modelCommand = new GetObjectCommand({
      Bucket: process.env.R2_BUCKET,
      Key: plainProduct.model.fileKey,
    });
    signedModelUrl = await getSignedUrl(r2, modelCommand, { expiresIn: 900 }); // 15 min
  }

  // 🔹 Signed URLs for additional files
  const filesWithSignedUrl = await Promise.all(
    (plainProduct.files || []).map(async (file) => {
      const fileCommand = new GetObjectCommand({
        Bucket: process.env.R2_BUCKET,
        Key: file.r2Key,
      });
      const signedUrl = await getSignedUrl(r2, fileCommand, { expiresIn: 900 });

      return {
        ...file,
        name: file.name || file.r2Key.split("/").pop(), // ensure filename
        signedUrl, // 🔑 always return this
        url: signedUrl, // alias for backward compatibility
      };
    })
  );

  return {
    ...plainProduct,
    signedModelUrl,
    files: filesWithSignedUrl,
  };
}
