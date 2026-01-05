



import fs from "fs";
import path from "path";
import { v4 as uuidv4 } from "uuid";
import { r2UploadBuffer, r2, r2DeleteObject } from "../config/r2.js";
import ProductModel from "../models/product.model.js";
import { attachSignedUrl } from "../utils/signedUrlHelper.js";
import { DeleteObjectCommand } from "@aws-sdk/client-s3";

import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import CategoryModel from "../models/category.model.js";
import SubCategoryModel from "../models/subCategory.model.js";
import mongoose from "mongoose";
import slugify from "slugify";

import {uploadImageToR2} from "../utils/uploadImageR2.js";
import { attachSignedUrlsToImages } from "../utils/attachSignedUrlToImage.js";
import { attachImageSignedUrls } from "../utils/imageSignedUrlHelper.js";
// Make sure this import exists
import { deleteImageFromR2 } from "../utils/uploadImageR2.js";
import connectDB from "../config/connectDB.js";










export const createProductController = async (req, res) => {
  try {
     // ✅ ADD THIS: Ensure database connection first
        await connectDB();
    let {
      name,
      // image,
      category,
      subCategory,
      extension,
      price,
      discount,
      description,
      more_details,
      modelName,
      modelDescription
    } = req.body;

  const cleanString = (str) => {
      if (typeof str !== 'string') return str;
      // Remove surrounding quotes if they exist
      return str.replace(/^"(.*)"$/, '$1').replace(/^'(.*)'$/, '$1');
    };

      // ✅ Clean all string fields
    name = cleanString(name);
    extension = cleanString(extension);
    description = cleanString(description);
    modelName = cleanString(modelName);
    modelDescription = cleanString(modelDescription);

     // ✅ Parse numeric fields
    const numericPrice = parseFloat(cleanString(price));
    const numericDiscount = discount ? parseFloat(cleanString(discount)) : 0;

     // ✅ Handle image upload to R2 (NEW IMAGE SYSTEM)
    let uploadedImages = [];
    if (req.files?.images) {
      for (const imageFile of req.files.images) {
        const uploadResult = await uploadImageToR2(imageFile);
        uploadedImages.push(uploadResult);
      }
    }
    
   // Validate required fields including images
    if (!name || !uploadedImages.length || !category || !subCategory || !extension || !price || !description) {
      // Clean up uploaded images if validation fails
      if (uploadedImages.length > 0) {
        for (const image of uploadedImages) {
          await deleteImageFromR2(image.key).catch(console.error);
        }
      }
      return res.status(400).json({
        message: "Enter all required fields including at least one image",
        error: true,
        success: false
      });
    }

    // ✅ Parse arrays safely
    const parsedCategory = Array.isArray(category) ? category : JSON.parse(category);
    const parsedSubCategory = Array.isArray(subCategory) ? subCategory : JSON.parse(subCategory);
    const parsedMoreDetails = more_details ? JSON.parse(more_details) : {};

    let modelMetadata = null;
    const uploadedFiles = [];

    // -------------------
    // 🧩 Handle single 3D model upload
    // -------------------
   if (req.files && Array.isArray(req.files.file) && req.files.file.length > 0) {
  const modelFile = req.files.file[0];
  const ext = path.extname(modelFile.originalname).toLowerCase();

  if (![".glb", ".gltf"].includes(ext)) {
    console.warn(`Skipping model upload: invalid extension (${ext})`);
  } else {
    const key = `models/${uuidv4()}-${modelFile.originalname}`;
    await r2UploadBuffer(key, modelFile.buffer, ext === ".glb" ? "model/gltf-binary" : "model/gltf+json");

    modelMetadata = {
      originalFile: modelFile.originalname,
      fileKey: key,
      fileType: ext,
      name: modelName || modelFile.originalname,
      description: modelDescription || ""
    };
  }
}


    // -------------------
    // 🧩 Handle additional ZIP files (optional)
    // -------------------
    if (req.files?.files?.length > 0) {
      for (const file of req.files.files) {
        const ext = path.extname(file.originalname).toLowerCase();

        if (ext !== ".zip") continue; // Skip invalid files

        const key = `files/${Date.now()}-${file.originalname}`;
        await r2UploadBuffer(key, file.buffer, file.mimetype);

        uploadedFiles.push({
          id: uuidv4(),
          originalName: file.originalname,
          r2Key: key,
          size: file.size,
          mimeType: file.mimetype,
          uploadedAt: new Date()
        });
      }
    }

    // ✅ Prevent duplicate-key/null-file bug
    // → Only include files field if at least one file is uploaded
    const productData = {
      name,
      image : uploadedImages,
      category: parsedCategory,
      subCategory: parsedSubCategory,
      extension,
      price,
      discount,
      description,
      more_details: parsedMoreDetails,
      ...(modelMetadata && { model: modelMetadata }),
      ...(uploadedFiles.length > 0 ? { files: uploadedFiles } : {}) // ✅ Only include if not empty
    };

    // -------------------
    // 🧩 Save product
    // -------------------
    const product = new ProductModel(productData);
    const savedProduct = await product.save();

  // Use both functions: existing for models/files + new for images
    const productWithModelUrls = await attachSignedUrl(savedProduct.toObject());
    const productWithAllUrls = await attachImageSignedUrls(productWithModelUrls);

    return res.status(201).json({
      message: "Product created successfully",
      data: productWithAllUrls,
      error: false,
      success: true
    });

  } catch (error) {
    console.error("Error creating product:", error);
    return res.status(500).json({
      message: error.message || error,
      error: true,
      success: false
    });
  }
};




export const updateProductDetails = async (req, res) => {
  try {  // ✅ ADD THIS: Ensure database connection first
        await connectDB();
    let { 
      _id, 
      category, 
      subCategory, 
      more_details, 
      deletedFiles = [], 
      deletedImages = [], // NEW: Track deleted images
      existingImages = [],
      ...updateFields 
    } = req.body;

    if (!_id) {
      return res.status(400).json({ 
        message: "Provide product _id", 
        error: true, 
        success: false 
      });
    }

    // Parse JSON strings
    try {
      if (typeof category === "string") category = JSON.parse(category);
      if (typeof subCategory === "string") subCategory = JSON.parse(subCategory);
      if (typeof more_details === "string") more_details = JSON.parse(more_details);
      if (typeof deletedFiles === "string") deletedFiles = JSON.parse(deletedFiles);
      if (typeof deletedImages === "string") deletedImages = JSON.parse(deletedImages); // NEW
      if (typeof existingImages === "string") existingImages = JSON.parse(existingImages);
    } catch (err) {
      return res.status(400).json({ 
        message: "Invalid JSON format", 
        error: true, 
        success: false 
      });
    }

    const product = await ProductModel.findById(_id);
    if (!product) {
      return res.status(404).json({ 
        message: "Product not found", 
        error: true, 
        success: false 
      });
    }

    // NEW: Handle image deletions first
    if (deletedImages.length > 0 && product.image?.length) {
      const remainingImages = [];
      for (const image of product.image) {
        if (deletedImages.includes(image.key)) {
          try {
            await deleteImageFromR2(image.key);
            console.log(`Deleted image from R2: ${image.key}`);
          } catch (err) {
            console.warn("Failed to delete image from R2:", err.message);
          }
        } else {
          remainingImages.push(image);
        }
      }
      product.image = remainingImages;
    }

    // Handle new image uploads
    let uploadedImages = [];
    if (req.files?.images) {
      for (const imageFile of req.files.images) {
        const uploadResult = await uploadImageToR2(imageFile); // Using new function
        uploadedImages.push(uploadResult);
      }
    }

    // Combine existing and new images (proper image objects, not just URLs)
    if (existingImages.length > 0 || uploadedImages.length > 0) {
      // Filter out any deleted images from existingImages and combine with new uploads
      const filteredExistingImages = product.image.filter(img => 
        !deletedImages.includes(img.key)
      );
      updateFields.image = [...filteredExistingImages, ...uploadedImages];
    }

    // Update other fields
    if (category) updateFields.category = category;
    if (subCategory) updateFields.subCategory = subCategory;
    if (more_details) updateFields.more_details = more_details;

    // Auto-update slug if name changed
    if (updateFields.name && updateFields.name !== product.name) {
      const baseSlug = slugify(updateFields.name, { 
        lower: true, 
        strict: true,
        remove: /[*+~.()'"!:@]/g 
      });
      const uniqueId = uuidv4().slice(0, 12);
      updateFields.slug = `${baseSlug}-${uniqueId}`;
    }

    // Delete requested ZIP files
    if (deletedFiles.length && product.files?.length) {
      const remainingFiles = [];
      for (const file of product.files) {
        if (deletedFiles.includes(file.r2Key)) {
          try {
            await r2DeleteObject(file.r2Key);
          } catch (err) {
            console.warn("Failed to delete file from R2:", err.message);
          }
        } else {
          remainingFiles.push(file);
        }
      }
      product.files = remainingFiles;
    }

    // Handle new 3D model file
    const modelFiles = req.files?.file || [];
    if (modelFiles.length > 0) {
      const file = modelFiles[0];
      const ext = path.extname(file.originalname).toLowerCase();

      if (![".gltf", ".glb"].includes(ext)) {
        return res.status(400).json({
          message: "Only .gltf or .glb files allowed",
          error: true,
          success: false
        });
      }

      // Delete old model if exists
      if (product.model?.fileKey) {
        try {
          await r2DeleteObject(product.model.fileKey);
        } catch (err) {
          console.warn("Failed to delete old model:", err.message);
        }
      }

      const key = `models/${_id}-${Date.now()}-${file.originalname}`;
      await r2UploadBuffer(key, file.buffer, ext === ".gltf" ? "model/gltf+json" : "model/gltf-binary");

      updateFields.model = {
        originalFile: file.originalname,
        fileKey: key,
        fileType: ext,
        name: req.body.modelName || file.originalname,
        description: req.body.modelDescription || ""
      };
    }

    // Handle new ZIP uploads
    const additionalFiles = req.files?.files || [];
    if (additionalFiles.length > 0) {
      if (!product.files) product.files = [];

      if (product.files.length + additionalFiles.length > 15) {
        return res.status(400).json({
          message: `You reached the limit of 15 upload files.`,
          error: true,
          success: false
        });
      }

      for (const file of additionalFiles) {
        if (!file.originalname.endsWith(".zip")) continue;

        const r2Key = `files/${Date.now()}-${file.originalname}`;
        await r2UploadBuffer(r2Key, file.buffer, file.mimetype);

        product.files.push({
          id: uuidv4(),
          originalName: file.originalname,
          r2Key,
          size: file.size,
          mimeType: file.mimetype,
          uploadedAt: new Date()
        });
      }
    }

    // Apply all updates
    Object.assign(product, updateFields);
    const updatedProduct = await product.save();

    // Generate signed URLs for response
    const productWithModelUrls = await attachSignedUrl(updatedProduct.toObject());
    const productWithAllUrls = await attachImageSignedUrls(productWithModelUrls);

    return res.json({
      message: "Product updated successfully",
      data: productWithAllUrls,
      error: false,
      success: true
    });
  } catch (error) {
    console.error("Update Product Error:", error);
    return res.status(500).json({
      message: error.message || "Internal server error",
      error: true,
      success: false
    });
  }
};



export const deleteProductDetails = async (req, res) => {
  try { 
     // ✅ ADD THIS: Ensure database connection first
        await connectDB();
    const { _id } = req.body;

    if (!_id) {
      return res.status(400).json({ 
        message: "Provide _id", 
        error: true, 
        success: false 
      });
    }

    const product = await ProductModel.findById(_id);
    if (!product) {
      return res.status(404).json({ 
        message: "Product not found", 
        error: true, 
        success: false 
      });
    }

    // NEW: Delete all images from R2
    if (product.image && Array.isArray(product.image)) {
      for (const image of product.image) {
        if (image.key) {
          try {
            await deleteImageFromR2(image.key);
            console.log(`Deleted image from R2: ${image.key}`);
          } catch (err) {
            console.error(`Failed to delete image ${image.key} from R2:`, err);
          }
        }
      }
    }

    // Delete model file from R2
    if (product.model?.fileKey) {
      try {
        await r2DeleteObject(product.model.fileKey);
        console.log(`Deleted model from R2: ${product.model.fileKey}`);
      } catch (err) {
        console.error("Error deleting model from R2:", err);
      }
    }

    // Delete additional files from R2
    if (product.files?.length) {
      for (const file of product.files) {
        try {
          await r2DeleteObject(file.r2Key);
          console.log(`Deleted file from R2: ${file.r2Key}`);
        } catch (err) {
          console.error(`Error deleting file ${file.r2Key} from R2:`, err);
        }
      }
    }

    // Finally delete product document
    await ProductModel.findByIdAndDelete(_id);

    return res.json({
      message: "Product and all associated files (images, models, zip files) deleted successfully",
      error: false,
      success: true
    });
  } catch (error) {
    console.error("Delete error:", error);
    return res.status(500).json({
      message: error.message || error,
      error: true,
      success: false
    });
  }
};



export const getProductController = async (req, res) => {
  try {
     // ✅ ADD THIS: Ensure database connection first
        await connectDB();
    let { page = 1, limit = 10, search } = req.query;
    page = parseInt(page);
    limit = parseInt(limit);
    
    const query = search ? { $text: { $search: search } } : {};
    const skip = (page - 1) * limit;

    const [products, totalCount] = await Promise.all([
      ProductModel.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate("category subCategory")
        .lean(),
      ProductModel.countDocuments(query)
    ]);

    // ✅ FIXED: Proper async flow with both URL attachments
    const dataWithSignedUrls = await Promise.all(
      products.map(async (product) => {
        // Step 1: Attach signed URLs for models and files
        const productWithModelUrls = await attachSignedUrl(product);
        
        // Step 2: Attach signed URLs for images
        const productWithAllUrls = await attachImageSignedUrls(productWithModelUrls);
        
        // ✅ Debug: Check if signed URLs are properly attached
        console.log('🔍 Final product image data:', {
          productId: productWithAllUrls._id,
          productName: productWithAllUrls.name,
          imagesCount: productWithAllUrls.image?.length,
          firstImage: productWithAllUrls.image?.[0] ? {
            hasSignedUrl: !!productWithAllUrls.image[0].signedUrl,
            signedUrl: productWithAllUrls.image[0].signedUrl?.substring(0, 50) + '...',
            hasUrl: !!productWithAllUrls.image[0].url
          } : 'No images'
        });
        
        return productWithAllUrls;
      })
    );

    return res.json({
      message: "Product data with signed model URLs",
      error: false,
      success: true,
      totalCount,
      totalNoPage: Math.ceil(totalCount / limit),
      data: dataWithSignedUrls
    });
  } catch (error) {
    console.error("Error fetching product list:", error);
    return res.status(500).json({
      message: error.message || error,
      error: true,
      success: false
    });
  }
};

export const getProductDetails = async (req, res) => {
  try {
     // ✅ ADD THIS: Ensure database connection first
        await connectDB();
    const { productId } = req.query;

    const product = await ProductModel.findById(productId).lean();
    if (!product) {
      return res.status(404).json({ message: "Product not found", error: true, success: false });
    }

    // ✅ FIXED: Apply both URL attachments
    const productWithModelUrls = await attachSignedUrl(product);
    const productWithAllUrls = await attachImageSignedUrls(productWithModelUrls);

    // ✅ Debug: Verify signed URLs
    console.log('🔍 Product Details - Image signed URLs:', {
      productId: productWithAllUrls._id,
      images: productWithAllUrls.image?.map(img => ({
        hasSignedUrl: !!img.signedUrl,
        signedUrlPreview: img.signedUrl?.substring(0, 50) + '...'
      }))
    });

    return res.json({
      message: "Product details with model and files",
      data: productWithAllUrls,
      error: false,
      success: true
    });
  } catch (error) {
    console.error("Get Product Details Error:", error);
    return res.status(500).json({
      message: error.message || error,
      error: true,
      success: false
    });
  }
};









export const getProductByCategory = async (req, res) => {
  try {
     // ✅ ADD THIS: Ensure database connection first
        await connectDB();
    const { id } = req.body;

    if (!id) {
      return res.status(400).json({ 
        message: "Provide category id", 
        error: true, 
        success: false 
      });
    }

    let categoryQuery;

    // Check if id is a valid ObjectId
    if (mongoose.Types.ObjectId.isValid(id)) {
      categoryQuery = { category: { $in: [id] } };
    } else {
      // If it's a string (category name/slug), find the category first
      const category = await CategoryModel.findOne({ 
        $or: [
          { name: id },
          { slug: id }
        ] 
      });
      
      if (!category) {
        return res.status(404).json({
          message: "Category not found",
          error: true,
          success: false
        });
      }
      categoryQuery = { category: { $in: [category._id] } };
    }

    const products = await ProductModel.find(categoryQuery)
      .limit(15)
      .populate("category subCategory")
      .lean(); // ✅ Added lean
      
    // ✅ FIXED: Attach signed URLs for both models AND images
    const dataWithSignedUrls = await Promise.all(
      products.map(async (product) => {
        const productWithModelUrls = await attachSignedUrl(product);
        const productWithAllUrls = await attachImageSignedUrls(productWithModelUrls);
        return productWithAllUrls;
      })
    );

    return res.json({
      message: "Category product list",
      data: dataWithSignedUrls,
      error: false,
      success: true
    });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(404).json({
        message: "Invalid category ID",
        error: true,
        success: false
      });
    }
    
    return res.status(500).json({
      message: error.message || error,
      error: true,
      success: false
    });
  }
};



export const getProductByCategoryAndSubCategory = async (req, res) => {
  try {
     // ✅ ADD THIS: Ensure database connection first
        await connectDB();
    let { categoryId, subCategoryId, page = 1, limit = 10 } = req.body;

    if (!categoryId || !subCategoryId) {
      return res.status(400).json({
        message: "Provide categoryId and subCategoryId",
        error: true,
        success: false
      });
    }

    // Build query based on whether parameters are ObjectIds or names
    let categoryQuery = {};
    let subCategoryQuery = {};

    // Check if categoryId is a valid ObjectId
    if (mongoose.Types.ObjectId.isValid(categoryId)) {
      categoryQuery = { category: { $in: [categoryId] } };
    } else {
      // If it's a string (category name/slug), find the category first
      const category = await CategoryModel.findOne({ 
        $or: [
          { name: categoryId },
          { slug: categoryId }
        ] 
      });
      
      if (!category) {
        return res.status(404).json({
          message: "404 Page Not Found",
          error: true,
          success: false
        });
      }
      categoryQuery = { category: { $in: [category._id] } };
    }

    // Check if subCategoryId is a valid ObjectId
    if (mongoose.Types.ObjectId.isValid(subCategoryId)) {
      subCategoryQuery = { subCategory: { $in: [subCategoryId] } };
    } else {
      // If it's a string (subcategory name/slug), find the subcategory first
      const subCategory = await SubCategoryModel.findOne({ 
        $or: [
          { name: subCategoryId },
          { slug: subCategoryId }
        ] 
      });
      
      if (!subCategory) {
        return res.status(404).json({
          message: "Subcategory not found",
          error: true,
          success: false
        });
      }
      subCategoryQuery = { subCategory: { $in: [subCategory._id] } };
    }

    const query = { ...categoryQuery, ...subCategoryQuery };
    const skip = (page - 1) * limit;

    const [data, dataCount] = await Promise.all([
      ProductModel.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate("category subCategory")
        .lean(), // ✅ Added lean
      ProductModel.countDocuments(query)
    ]);

    // ✅ FIXED: Attach signed URLs for both models AND images
    const dataWithSignedUrls = await Promise.all(
      data.map(async (product) => {
        const productWithModelUrls = await attachSignedUrl(product);
        const productWithAllUrls = await attachImageSignedUrls(productWithModelUrls);
        return productWithAllUrls;
      })
    );

    return res.json({
      message: "Product list",
      data: dataWithSignedUrls,
      totalCount: dataCount,
      page,
      limit,
      success: true,
      error: false
    });
  } catch (error) {
    // Handle CastError specifically
    if (error.name === 'CastError') {
      return res.status(404).json({
        message: "Invalid category or subcategory ID",
        error: true,
        success: false
      });
    }
    
    return res.status(500).json({
      message: error.message || error,
      error: true,
      success: false
    });
  }
};


export const searchProduct = async (req, res) => {
  try {
     // ✅ ADD THIS: Ensure database connection first
        await connectDB();
    let { search = "", page = 1, limit = 12 } = req.body;
    page = parseInt(page);
    limit = parseInt(limit);
    const skip = (page - 1) * limit;

    // If no search term, return empty immediately (prevents showing all)
    if (!search.trim()) {
      return res.json({
        message: "Empty search query",
        error: false,
        success: true,
        data: [],
        totalCount: 0,
        totalPage: 0,
        page,
        limit,
      });
    }

    let categoryIds = [];
    let subCategoryIds = [];
    let textProductIds = [];

    // Step 1: Find matching categories
    const categories = await CategoryModel.find({
      name: { $regex: search, $options: "i" },
    }).select("_id");
    categoryIds = categories.map(c => c._id);

    // Step 2: Find matching subcategories
    const subCategories = await SubCategoryModel.find({
      name: { $regex: search, $options: "i" },
    }).select("_id");
    subCategoryIds = subCategories.map(sc => sc._id);

    // Step 3: Find product IDs using text index (name + description)
    textProductIds = await ProductModel.find({
      $text: { $search: search },
    }).distinct("_id");

    // Step 4: Combine into OR query (only valid conditions)
    const orClauses = [];
    if (textProductIds.length) orClauses.push({ _id: { $in: textProductIds } });
    if (categoryIds.length) orClauses.push({ category: { $in: categoryIds } });
    if (subCategoryIds.length) orClauses.push({ subCategory: { $in: subCategoryIds } });

    // Step 5: If nothing matched, return empty
    if (!orClauses.length) {
      return res.json({
        message: "No products found",
        error: false,
        success: true,
        data: [],
        totalCount: 0,
        totalPage: 0,
        page,
        limit,
      });
    }

    const finalQuery = { $or: orClauses };

    // Step 6: Fetch products with pagination
    const [products, totalCount] = await Promise.all([
      ProductModel.find(finalQuery)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate("category subCategory")
        .lean(), // ✅ Added lean
      ProductModel.countDocuments(finalQuery),
    ]);

    // ✅ FIXED: Attach signed URLs for both models AND images
    const productsWithSignedUrls = await Promise.all(
      products.map(async (product) => {
        const productWithModelUrls = await attachSignedUrl(product);
        const productWithAllUrls = await attachImageSignedUrls(productWithModelUrls);
        return productWithAllUrls;
      })
    );

    // Step 8: Return results
    return res.json({
      message: "Product data fetched successfully",
      error: false,
      success: true,
      data: productsWithSignedUrls,
      totalCount,
      totalPage: Math.ceil(totalCount / limit),
      page,
      limit,
    });
  } catch (error) {
    console.error("Error in searchProduct:", error);
    return res.status(500).json({
      message: error.message || "Internal server error",
      error: true,
      success: false,
    });
  }
};

export const getSimilarProducts = async (req, res) => {
  try {
     // ✅ ADD THIS: Ensure database connection first
        await connectDB();
    const { productId } = req.body;

    if (!productId) {
      return res.status(400).json({
        message: "Product ID is required",
        error: true,
        success: false
      });
    }

    const currentProduct = await ProductModel.findById(productId);
    if (!currentProduct) {
      return res.status(404).json({ message: "Product not found", error: true, success: false });
    }

    const similarProducts = await ProductModel.find({
      _id: { $ne: productId },
      category: { $in: currentProduct.category },
      publish: true
    })
    .limit(10)
    .populate("category subCategory") // ✅ Added populate
    .lean(); // ✅ Added lean

    // ✅ FIXED: Attach signed URLs for both models AND images
    const dataWithSignedUrls = await Promise.all(
      similarProducts.map(async (product) => {
        const productWithModelUrls = await attachSignedUrl(product);
        const productWithAllUrls = await attachImageSignedUrls(productWithModelUrls);
        return productWithAllUrls;
      })
    );

    return res.json({
      message: "Similar category products",
      data: dataWithSignedUrls,
      error: false,
      success: true
    });
  } catch (error) {
    return res.status(500).json({
      message: error.message || "Server error",
      error: true,
      success: false
    });
  }
};



export const getLatestProducts = async (req, res) => {
  try {
     // ✅ ADD THIS: Ensure database connection first
        await connectDB();
    // ✅ Get 'count' from query (default 10)
    let { count } = req.query;
    count = parseInt(count, 10) || 10;

    // ✅ Fetch latest published products
    const latestProducts = await ProductModel.find({ publish: true })
      .sort({ createdAt: -1 })
      .limit(count)
      .populate("category subCategory") // ✅ Added populate
      .lean(); // ✅ Added lean for better performance

    // ✅ FIXED: Attach signed URLs for both models AND images
    const dataWithSignedUrls = await Promise.all(
      latestProducts.map(async (product) => {
        const productWithModelUrls = await attachSignedUrl(product);
        const productWithAllUrls = await attachImageSignedUrls(productWithModelUrls);
        return productWithAllUrls;
      })
    );

    // ✅ Standard response format
    return res.json({
      message: `Latest ${count} products`,
      data: dataWithSignedUrls,
      success: true,
      error: false,
    });
  } catch (error) {
    console.error("Error in getLatestProducts:", error);

    return res.status(500).json({
      message: error.message || "Internal server error",
      success: false,
      error: true,
    });
  }
};

export const getRandomProducts = async (req, res) => {
  try {
     // ✅ ADD THIS: Ensure database connection first
        await connectDB();
    let { count } = req.query;
    count = parseInt(count) || 10;

    // Get total number of published products
    const totalProducts = await ProductModel.countDocuments({ publish: true });

    let randomProducts = [];
    
    if (totalProducts === 0) {
      // No products available
      return res.json({
        message: "No products available",
        data: [],
        error: false,
        success: true,
        totalAvailable: 0
      });
    }
    
    // Use actual available count (don't exceed total products)
    const actualCount = Math.min(count, totalProducts);

    if (totalProducts <= actualCount) {
      // If total <= count, fetch all products
      randomProducts = await ProductModel.find({ publish: true })
        .sort({ createdAt: -1 })
        .populate("category subCategory")
        .lean();
    } else {
      // Else randomly sample 'actualCount' products
      randomProducts = await ProductModel.aggregate([
        { $match: { publish: true } },
        { $sample: { size: actualCount } }
      ]);
      
      // Populate after aggregation
      await ProductModel.populate(randomProducts, { path: 'category subCategory' });
    }

    // Attach signed URLs for both models AND images
    const dataWithSignedUrls = await Promise.all(
      randomProducts.map(async (product) => {
        const productWithModelUrls = await attachSignedUrl(product);
        const productWithAllUrls = await attachImageSignedUrls(productWithModelUrls);
        return productWithAllUrls;
      })
    );

    return res.json({
      message: `Random product list (${actualCount} of ${totalProducts} available)`,
      data: dataWithSignedUrls, // Return only actual products, no duplicates
      error: false,
      success: true,
      totalAvailable: totalProducts,
      returnedCount: actualCount
    });

  } catch (error) {
    return res.status(500).json({
      message: error.message || error,
      error: true,
      success: false
    });
  }
};

export const getAvailableProducts = async (req, res) => {
  try {
     // ✅ ADD THIS: Ensure database connection first
        await connectDB();
    // Get query params (default 16 per page)
    const count = parseInt(req.query.count) || 16;
    const page = parseInt(req.query.page) || 1;
    const skip = (page - 1) * count;

    // Fetch only published products with pagination
    const [products, totalCount] = await Promise.all([
      ProductModel.find({ publish: true })
        .skip(skip)
        .limit(count)
        .sort({ createdAt: -1 })
        .populate("category subCategory") // ✅ Added populate
        .lean(), // ✅ Added lean() for better performance
      ProductModel.countDocuments({ publish: true })
    ]);

    // ✅ FIXED: Attach signed URLs for both models AND images
    const dataWithSignedUrls = await Promise.all(
      products.map(async (product) => {
        // Step 1: Attach signed URLs for models and files
        const productWithModelUrls = await attachSignedUrl(product);
        // Step 2: Attach signed URLs for images
        const productWithAllUrls = await attachImageSignedUrls(productWithModelUrls);
        return productWithAllUrls;
      })
    );

    return res.json({
      message: "Available product list",
      data: dataWithSignedUrls,
      totalCount,
      totalPage: Math.ceil(totalCount / count),
      currentPage: page,
      hasMore: page * count < totalCount,
      error: false,
      success: true,
    });
  } catch (error) {
    console.error("Error in getAvailableProducts:", error);
    return res.status(500).json({
      message: error.message || "Internal server error",
      error: true,
      success: false,
    });
  }
};






