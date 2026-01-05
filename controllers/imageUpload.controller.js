// controllers/imageUpload.controller.js
import { uploadImageToR2, deleteImageFromR2 } from "../utils/uploadImageR2.js";
import { attachImageSignedUrls } from "../utils/imageSignedUrlHelper.js";
import ProductModel from "../models/product.model.js";
import connectDB from "../config/connectDB.js";

/**
 * Upload images to R2 and attach to product
 * POST /api/upload/image
 */
export const uploadProductImagesController = async (req, res) => {
  try {  // ✅ ADD THIS: Ensure database connection first
        await connectDB();
    const { productId } = req.body;
    
    if (!productId) {
      return res.status(400).json({
        message: "Product ID is required",
        error: true,
        success: false
      });
    }

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        message: "No images provided",
        error: true,
        success: false
      });
    }

    // Find the product
    const product = await ProductModel.findById(productId);
    if (!product) {
      return res.status(404).json({
        message: "Product not found",
        error: true,
        success: false
      });
    }

    // Upload each image to R2
    const uploadedImages = [];
    for (const file of req.files) {
      const imageData = await uploadImageToR2(file);
      uploadedImages.push(imageData);
    }

    // Add new images to product
    product.image.push(...uploadedImages);
    const updatedProduct = await product.save();

    // Generate signed URLs for the response
    const productWithUrls = await attachImageSignedUrls(updatedProduct.toObject());

    return res.status(200).json({
      message: "Images uploaded successfully",
      data: {
        product: productWithUrls,
        uploadedImages: uploadedImages.map(img => ({
          key: img.key,
          originalName: img.originalName,
          size: img.size
        }))
      },
      error: false,
      success: true
    });

  } catch (error) {
    console.error("Error uploading product images:", error);
    return res.status(500).json({
      message: error.message || "Internal server error",
      error: true,
      success: false
    });
  }
};

/**
 * Delete specific image from product and R2
 * DELETE /api/upload/image/:productId/:imageKey
 */
export const deleteProductImageController = async (req, res) => {
  try { // ✅ ADD THIS: Ensure database connection first
        await connectDB();
    const { productId, imageKey } = req.params;

    const product = await ProductModel.findById(productId);
    if (!product) {
      return res.status(404).json({
        message: "Product not found",
        error: true,
        success: false
      });
    }

    // Find the image in the product
    const imageIndex = product.image.findIndex(img => img.key === imageKey);
    if (imageIndex === -1) {
      return res.status(404).json({
        message: "Image not found in product",
        error: true,
        success: false
      });
    }

    // Delete from R2
    await deleteImageFromR2(imageKey);

    // Remove from product
    product.image.splice(imageIndex, 1);
    await product.save();

    return res.status(200).json({
      message: "Image deleted successfully",
      error: false,
      success: true
    });

  } catch (error) {
    console.error("Error deleting product image:", error);
    return res.status(500).json({
      message: error.message || "Internal server error",
      error: true,
      success: false
    });
  }
};