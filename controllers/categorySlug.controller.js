// // controllers/categorySlug.controller.js
// import CategoryModel from "../models/category.model.js";
// import SubCategoryModel from "../models/subCategory.model.js";
// import ProductModel from "../models/product.model.js";
// import slugify from "slugify";

// // 👇 GET CATEGORY BY SLUG
// export const getCategoryBySlug = async (req, res) => {
//     try {
//         const { slug } = req.params;

//         if (!slug) {
//             return res.status(400).json({
//                 success: false,
//                 message: "Category slug is required",
//                 error: true
//             });
//         }

//         const category = await CategoryModel.findOne({ slug })
//             .select('-__v')
//             .lean();

//         if (!category) {
//             return res.status(404).json({
//                 success: false,
//                 message: "Category not found",
//                 error: true
//             });
//         }

//         // Get subcategories for this category
//         const subCategories = await SubCategoryModel.find({
//             category: category._id
//         })
//         .select('name slug image')
//         .lean();

//         // Get products count for this category
//         const productsCount = await ProductModel.countDocuments({
//             category: category._id
//         });

//         res.status(200).json({
//             success: true,
//             data: {
//                 ...category,
//                 subCategories,
//                 productsCount
//             },
//             error: false
//         });

//     } catch (error) {
//         console.error("Get category by slug error:", error);
//         return res.status(500).json({
//             message: error.message || error,
//             error: true,
//             success: false
//         });
//     }
// };

// // 👇 GET ALL CATEGORIES WITH SLUGS
// export const getAllCategoriesWithSlugs = async (req, res) => {
//     try {
//         const categories = await CategoryModel.find({})
//             .select('name slug image')
//             .sort({ createdAt: -1 })
//             .lean();

//         res.status(200).json({
//             success: true,
//             count: categories.length,
//             data: categories,
//             error: false
//         });

//     } catch (error) {
//         console.error("Get categories with slugs error:", error);
//         return res.status(500).json({
//             message: error.message || error,
//             error: true,
//             success: false
//         });
//     }
// };

// // 👇 GENERATE SLUGS FOR EXISTING CATEGORIES
// export const generateSlugsForExistingCategories = async (req, res) => {
//     try {
//         const categories = await CategoryModel.find({ 
//             slug: { $exists: false } 
//         });
        
//         let updatedCount = 0;

//         for (const category of categories) {
//             if (category.name) {
//                 const baseSlug = slugify(category.name, { 
//                     lower: true, 
//                     strict: true,
//                     remove: /[*+~.()'"!:@]/g 
//                 });
                
//                 let finalSlug = baseSlug;
//                 let counter = 1;
                
//                 while (await CategoryModel.findOne({ slug: finalSlug })) {
//                     finalSlug = `${baseSlug}-${counter}`;
//                     counter++;
//                 }
                
//                 category.slug = finalSlug;
//                 await category.save();
//                 updatedCount++;
//             }
//         }

//         res.status(200).json({
//             success: true,
//             message: `Generated slugs for ${updatedCount} categories`,
//             updatedCount,
//             error: false
//         });

//     } catch (error) {
//         console.error("Generate category slugs error:", error);
//         return res.status(500).json({
//             message: error.message || error,
//             error: true,
//             success: false
//         });
//     }
// };










// controllers/categorySlug.controller.js
import CategoryModel from "../models/category.model.js";
import SubCategoryModel from "../models/subCategory.model.js";
import ProductModel from "../models/product.model.js";
import slugify from "slugify";
import { attachImageSignedUrls } from "../utils/imageSignedUrlHelper.js"; // ✅ ADD THIS
import connectDB from "../config/connectDB.js";
// 👇 GET CATEGORY BY SLUG
export const getCategoryBySlug = async (req, res) => {
    try { // ✅ ADD THIS: Ensure database connection first
        await connectDB();
        const { slug } = req.params;

        if (!slug) {
            return res.status(400).json({
                success: false,
                message: "Category slug is required",
                error: true
            });
        }

        const category = await CategoryModel.findOne({ slug })
            .select('-__v')
            .lean();

        if (!category) {
            return res.status(404).json({
                success: false,
                message: "Category not found",
                error: true
            });
        }

        // ✅ ADD: Generate signed URLs for category images
        let categoryWithUrls = category;
        if (category.image && Array.isArray(category.image)) {
            categoryWithUrls = await attachImageSignedUrls(category);
        }

        // Get subcategories for this category
        const subCategories = await SubCategoryModel.find({
            category: category._id
        })
        .select('name slug image')
        .lean();

        // ✅ ADD: Generate signed URLs for subcategory images
        const subCategoriesWithUrls = await Promise.all(
            subCategories.map(async (subCat) => {
                if (subCat.image && Array.isArray(subCat.image)) {
                    return await attachImageSignedUrls(subCat);
                }
                return subCat;
            })
        );

        // Get products count for this category
        const productsCount = await ProductModel.countDocuments({
            category: category._id,
            publish: true // ✅ ADD: Only count published products
        });

        res.status(200).json({
            success: true,
            data: {
                ...categoryWithUrls,
                subCategories: subCategoriesWithUrls,
                productsCount
            },
            error: false
        });

    } catch (error) {
        console.error("Get category by slug error:", error);
        return res.status(500).json({
            message: error.message || error,
            error: true,
            success: false
        });
    }
};

// 👇 GET ALL CATEGORIES WITH SLUGS
export const getAllCategoriesWithSlugs = async (req, res) => {
    try { // ✅ ADD THIS: Ensure database connection first
        await connectDB();
        const categories = await CategoryModel.find({})
            .select('name slug image description') // ✅ ADD: Include description
            .sort({ createdAt: -1 })
            .lean();

        // ✅ ADD: Generate signed URLs for all categories
        const categoriesWithUrls = await Promise.all(
            categories.map(async (category) => {
                if (category.image && Array.isArray(category.image)) {
                    return await attachImageSignedUrls(category);
                }
                return category;
            })
        );

        res.status(200).json({
            success: true,
            count: categories.length,
            data: categoriesWithUrls, // ✅ RETURN: Categories with signed URLs
            error: false
        });

    } catch (error) {
        console.error("Get categories with slugs error:", error);
        return res.status(500).json({
            message: error.message || error,
            error: true,
            success: false
        });
    }
};

// 👇 GENERATE SLUGS FOR EXISTING CATEGORIES
export const generateSlugsForExistingCategories = async (req, res) => {
    try { // ✅ ADD THIS: Ensure database connection first
        await connectDB();
        const categories = await CategoryModel.find({ 
            $or: [
                { slug: { $exists: false } },
                { slug: null },
                { slug: "" }
            ]
        });
        
        let updatedCount = 0;
        let skippedCount = 0;

        for (const category of categories) {
            if (category.name) {
                const baseSlug = slugify(category.name, { 
                    lower: true, 
                    strict: true,
                    remove: /[*+~.()'"!:@]/g 
                });
                
                let finalSlug = baseSlug;
                let counter = 1;
                
                // ✅ IMPROVED: Check for existing slugs excluding current category
                while (await CategoryModel.findOne({ 
                    slug: finalSlug, 
                    _id: { $ne: category._id } 
                })) {
                    finalSlug = `${baseSlug}-${counter}`;
                    counter++;
                }
                
                category.slug = finalSlug;
                await category.save();
                updatedCount++;
                console.log(`✅ Generated slug for category: ${category.name} -> ${finalSlug}`);
            } else {
                skippedCount++;
                console.log(`⚠️ Skipped category without name: ${category._id}`);
            }
        }

        res.status(200).json({
            success: true,
            message: `Generated slugs for ${updatedCount} categories, skipped ${skippedCount}`,
            updatedCount,
            skippedCount,
            error: false
        });

    } catch (error) {
        console.error("Generate category slugs error:", error);
        return res.status(500).json({
            message: error.message || error,
            error: true,
            success: false
        });
    }
};

// ✅ ADD: GET CATEGORY BY ID (for backward compatibility)
export const getCategoryById = async (req, res) => {
    try { // ✅ ADD THIS: Ensure database connection first
        await connectDB();
        const { id } = req.params;

        if (!id) {
            return res.status(400).json({
                success: false,
                message: "Category ID is required",
                error: true
            });
        }

        const category = await CategoryModel.findById(id)
            .select('-__v')
            .lean();

        if (!category) {
            return res.status(404).json({
                success: false,
                message: "Category not found",
                error: true
            });
        }

        // ✅ Generate signed URLs for category images
        let categoryWithUrls = category;
        if (category.image && Array.isArray(category.image)) {
            categoryWithUrls = await attachImageSignedUrls(category);
        }

        res.status(200).json({
            success: true,
            data: categoryWithUrls,
            error: false
        });

    } catch (error) {
        console.error("Get category by ID error:", error);
        return res.status(500).json({
            message: error.message || error,
            error: true,
            success: false
        });
    }
};