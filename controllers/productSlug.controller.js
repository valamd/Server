import ProductModel from '../models/product.model.js';
import slugify from 'slugify';
import { v4 as uuidv4 } from 'uuid';
import { attachSignedUrl } from '../utils/signedUrlHelper.js';
import { attachImageSignedUrls } from '../utils/imageSignedUrlHelper.js'; // ✅ ADD THIS IMPORT
import connectDB from "../config/connectDB.js";

// 👇 GET PRODUCT BY SLUG (FIXED VERSION)
export const getProductBySlug = async (req, res) => {
  try {  // ✅ ADD THIS: Ensure database connection first
        await connectDB();
    const { slug } = req.params;

    if (!slug) {
      return res.status(400).json({
        success: false,
        message: "Product slug is required"
      });
    }

    const product = await ProductModel.findOne({ slug })
      .populate('category', 'name slug')
      .populate('subCategory', 'name slug')
      .select('-__v')
      .lean(); // ✅ ADD .lean() FOR BETTER PERFORMANCE

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    // ✅ FIXED: Generate signed URLs for BOTH models/files AND images
    const productWithModelUrls = await attachSignedUrl(product);
    const productWithAllUrls = await attachImageSignedUrls(productWithModelUrls);

    // ✅ Debug: Verify signed URLs are attached
    console.log('🔍 Product by Slug - Image signed URLs:', {
      productId: productWithAllUrls._id,
      productName: productWithAllUrls.name,
      images: productWithAllUrls.image?.map(img => ({
        hasSignedUrl: !!img.signedUrl,
        signedUrlPreview: img.signedUrl?.substring(0, 50) + '...'
      }))
    });

    res.status(200).json({
      success: true,
      data: productWithAllUrls // Use the product WITH ALL signed URLs
    });

  } catch (error) {
    console.error("Get product by slug error:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message
    });
  }
};

// 👇 GET ALL PRODUCTS WITH SLUGS (for testing)
export const getAllProductsWithSlugs = async (req, res) => {
  try {  // ✅ ADD THIS: Ensure database connection first
        await connectDB();
    const products = await ProductModel.find({})
      .select('name slug')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: products.length,
      data: products
    });

  } catch (error) {
    console.error("Get products with slugs error:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message
    });
  }
};

// 👇 UPDATE EXISTING PRODUCTS WITH SLUGS (one-time migration)
export const generateSlugsForExistingProducts = async (req, res) => {
  try {  // ✅ ADD THIS: Ensure database connection first
        await connectDB();
    const products = await ProductModel.find({ slug: { $exists: false } });
    let updatedCount = 0;

    for (const product of products) {
      if (product.name) {
        const baseSlug = slugify(product.name, { 
          lower: true, 
          strict: true,
          remove: /[*+~.()'"!:@]/g 
        });
        const uniqueId = uuidv4().slice(0, 12);
        product.slug = `${baseSlug}-${uniqueId}`;
        await product.save();
        updatedCount++;
      }
    }

    res.status(200).json({
      success: true,
      message: `Generated slugs for ${updatedCount} products`,
      updatedCount
    });

  } catch (error) {
    console.error("Generate slugs error:", error);
    res.status(500).json({
      success: false,
      message: "Error generating slugs",
      error: error.message
    });
  }
};