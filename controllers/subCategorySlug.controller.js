// // controllers/subCategorySlug.controller.js
// import SubCategoryModel from "../models/subCategory.model.js";
// import ProductModel from "../models/product.model.js";
// import slugify from "slugify";

// // 👇 GET SUBCATEGORY BY SLUG
// export const getSubCategoryBySlug = async (req, res) => {
//     try {
//         const { slug } = req.params;

//         if (!slug) {
//             return res.status(400).json({
//                 success: false,
//                 message: "Subcategory slug is required",
//                 error: true
//             });
//         }

//         const subCategory = await SubCategoryModel.findOne({ slug })
//             .populate('category', 'name slug image')
//             .select('-__v')
//             .lean();

//         if (!subCategory) {
//             return res.status(404).json({
//                 success: false,
//                 message: "Subcategory not found",
//                 error: true
//             });
//         }

//         // Get products count for this subcategory
//         const productsCount = await ProductModel.countDocuments({
//             subCategory: subCategory._id
//         });

//         res.status(200).json({
//             success: true,
//             data: {
//                 ...subCategory,
//                 productsCount
//             },
//             error: false
//         });

//     } catch (error) {
//         console.error("Get subcategory by slug error:", error);
//         return res.status(500).json({
//             message: error.message || error,
//             error: true,
//             success: false
//         });
//     }
// };

// // 👇 GET ALL SUBCATEGORIES WITH SLUGS
// export const getAllSubCategoriesWithSlugs = async (req, res) => {
//     try {
//         const subCategories = await SubCategoryModel.find({})
//             .populate('category', 'name slug')
//             .select('name slug image category')
//             .sort({ createdAt: -1 })
//             .lean();

//         res.status(200).json({
//             success: true,
//             count: subCategories.length,
//             data: subCategories,
//             error: false
//         });

//     } catch (error) {
//         console.error("Get subcategories with slugs error:", error);
//         return res.status(500).json({
//             message: error.message || error,
//             error: true,
//             success: false
//         });
//     }
// };

// // 👇 GENERATE SLUGS FOR EXISTING SUBCATEGORIES (One-time migration)
// export const generateSlugsForExistingSubCategories = async (req, res) => {
//     try {
//         const subCategories = await SubCategoryModel.find({ 
//             slug: { $exists: false } 
//         });
        
//         let updatedCount = 0;

//         for (const subCategory of subCategories) {
//             if (subCategory.name) {
//                 const baseSlug = slugify(subCategory.name, { 
//                     lower: true, 
//                     strict: true,
//                     remove: /[*+~.()'"!:@]/g 
//                 });
                
//                 let finalSlug = baseSlug;
//                 let counter = 1;
                
//                 while (await SubCategoryModel.findOne({ slug: finalSlug })) {
//                     finalSlug = `${baseSlug}-${counter}`;
//                     counter++;
//                 }
                
//                 subCategory.slug = finalSlug;
//                 await subCategory.save();
//                 updatedCount++;
//             }
//         }

//         res.status(200).json({
//             success: true,
//             message: `Generated slugs for ${updatedCount} subcategories`,
//             updatedCount,
//             error: false
//         });

//     } catch (error) {
//         console.error("Generate subcategory slugs error:", error);
//         return res.status(500).json({
//             message: error.message || error,
//             error: true,
//             success: false
//         });
//     }
// };





// controllers/subCategorySlug.controller.js
import SubCategoryModel from "../models/subCategory.model.js";
import ProductModel from "../models/product.model.js";
import slugify from "slugify";
import { attachImageSignedUrls } from "../utils/imageSignedUrlHelper.js"; // ✅ ADD THIS
import connectDB from "../config/connectDB.js";

// 👇 GET SUBCATEGORY BY SLUG
export const getSubCategoryBySlug = async (req, res) => {
    try { // ✅ ADD THIS: Ensure database connection first
        await connectDB();
        const { slug } = req.params;

        if (!slug) {
            return res.status(400).json({
                success: false,
                message: "Subcategory slug is required",
                error: true
            });
        }

        const subCategory = await SubCategoryModel.findOne({ slug })
            .populate('category', 'name slug image')
            .select('-__v')
            .lean();

        if (!subCategory) {
            return res.status(404).json({
                success: false,
                message: "Subcategory not found",
                error: true
            });
        }

        // ✅ ADD: Generate signed URLs for subcategory images
        let subCategoryWithUrls = subCategory;
        if (subCategory.image && Array.isArray(subCategory.image)) {
            subCategoryWithUrls = await attachImageSignedUrls(subCategory);
        }

        // ✅ ADD: Generate signed URLs for category images (if populated)
        if (subCategoryWithUrls.category && Array.isArray(subCategoryWithUrls.category)) {
            const categoriesWithUrls = await Promise.all(
                subCategoryWithUrls.category.map(async (cat) => {
                    if (cat.image && Array.isArray(cat.image)) {
                        return await attachImageSignedUrls(cat);
                    }
                    return cat;
                })
            );
            subCategoryWithUrls.category = categoriesWithUrls;
        }

        // Get products count for this subcategory
        const productsCount = await ProductModel.countDocuments({
            subCategory: subCategory._id,
            publish: true // ✅ ADD: Only count published products
        });

        res.status(200).json({
            success: true,
            data: {
                ...subCategoryWithUrls,
                productsCount
            },
            error: false
        });

    } catch (error) {
        console.error("Get subcategory by slug error:", error);
        return res.status(500).json({
            message: error.message || error,
            error: true,
            success: false
        });
    }
};

// 👇 GET ALL SUBCATEGORIES WITH SLUGS
export const getAllSubCategoriesWithSlugs = async (req, res) => {
    try { // ✅ ADD THIS: Ensure database connection first
        await connectDB();
        const subCategories = await SubCategoryModel.find({})
            .populate('category', 'name slug image description')
            .select('name slug image category description') // ✅ ADD: Include description
            .sort({ createdAt: -1 })
            .lean();

        // ✅ ADD: Generate signed URLs for all subcategories
        const subCategoriesWithUrls = await Promise.all(
            subCategories.map(async (subCat) => {
                let subCategoryWithUrls = subCat;
                
                // Generate signed URLs for subcategory images
                if (subCat.image && Array.isArray(subCat.image)) {
                    subCategoryWithUrls = await attachImageSignedUrls(subCat);
                }
                
                // Generate signed URLs for category images (if populated)
                if (subCategoryWithUrls.category && Array.isArray(subCategoryWithUrls.category)) {
                    const categoriesWithUrls = await Promise.all(
                        subCategoryWithUrls.category.map(async (cat) => {
                            if (cat.image && Array.isArray(cat.image)) {
                                return await attachImageSignedUrls(cat);
                            }
                            return cat;
                        })
                    );
                    subCategoryWithUrls.category = categoriesWithUrls;
                }
                
                return subCategoryWithUrls;
            })
        );

        res.status(200).json({
            success: true,
            count: subCategories.length,
            data: subCategoriesWithUrls, // ✅ RETURN: With signed URLs
            error: false
        });

    } catch (error) {
        console.error("Get subcategories with slugs error:", error);
        return res.status(500).json({
            message: error.message || error,
            error: true,
            success: false
        });
    }
};

// 👇 GENERATE SLUGS FOR EXISTING SUBCATEGORIES (One-time migration)
export const generateSlugsForExistingSubCategories = async (req, res) => {
    try {  // ✅ ADD THIS: Ensure database connection first
        await connectDB();
        const subCategories = await SubCategoryModel.find({ 
            $or: [ // ✅ IMPROVED: Handle more cases
                { slug: { $exists: false } },
                { slug: null },
                { slug: "" }
            ]
        });
        
        let updatedCount = 0;
        let skippedCount = 0;

        for (const subCategory of subCategories) {
            if (subCategory.name) {
                const baseSlug = slugify(subCategory.name, { 
                    lower: true, 
                    strict: true,
                    remove: /[*+~.()'"!:@]/g 
                });
                
                let finalSlug = baseSlug;
                let counter = 1;
                
                // ✅ IMPROVED: Check for existing slugs excluding current subcategory
                while (await SubCategoryModel.findOne({ 
                    slug: finalSlug, 
                    _id: { $ne: subCategory._id } 
                })) {
                    finalSlug = `${baseSlug}-${counter}`;
                    counter++;
                }
                
                subCategory.slug = finalSlug;
                await subCategory.save();
                updatedCount++;
                console.log(`✅ Generated slug for subcategory: ${subCategory.name} -> ${finalSlug}`);
            } else {
                skippedCount++;
                console.log(`⚠️ Skipped subcategory without name: ${subCategory._id}`);
            }
        }

        res.status(200).json({
            success: true,
            message: `Generated slugs for ${updatedCount} subcategories, skipped ${skippedCount}`,
            updatedCount,
            skippedCount,
            error: false
        });

    } catch (error) {
        console.error("Generate subcategory slugs error:", error);
        return res.status(500).json({
            message: error.message || error,
            error: true,
            success: false
        });
    }
};

// ✅ ADD: GET SUBCATEGORY BY ID (for backward compatibility)
export const getSubCategoryById = async (req, res) => {
    try {  // ✅ ADD THIS: Ensure database connection first
        await connectDB();
        const { id } = req.params;

        if (!id) {
            return res.status(400).json({
                success: false,
                message: "Subcategory ID is required",
                error: true
            });
        }

        const subCategory = await SubCategoryModel.findById(id)
            .populate('category', 'name slug image')
            .select('-__v')
            .lean();

        if (!subCategory) {
            return res.status(404).json({
                success: false,
                message: "Subcategory not found",
                error: true
            });
        }

        // ✅ Generate signed URLs for subcategory images
        let subCategoryWithUrls = subCategory;
        if (subCategory.image && Array.isArray(subCategory.image)) {
            subCategoryWithUrls = await attachImageSignedUrls(subCategory);
        }

        // ✅ Generate signed URLs for category images (if populated)
        if (subCategoryWithUrls.category && Array.isArray(subCategoryWithUrls.category)) {
            const categoriesWithUrls = await Promise.all(
                subCategoryWithUrls.category.map(async (cat) => {
                    if (cat.image && Array.isArray(cat.image)) {
                        return await attachImageSignedUrls(cat);
                    }
                    return cat;
                })
            );
            subCategoryWithUrls.category = categoriesWithUrls;
        }

        res.status(200).json({
            success: true,
            data: subCategoryWithUrls,
            error: false
        });

    } catch (error) {
        console.error("Get subcategory by ID error:", error);
        return res.status(500).json({
            message: error.message || error,
            error: true,
            success: false
        });
    }
};