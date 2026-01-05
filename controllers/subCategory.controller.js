// // controllers/subCategory.controller.js (UPDATED)
// import SubCategoryModel from "../models/subCategory.model.js";
// import slugify from "slugify";

// export const AddSubCategoryController = async(request,response)=>{
//     try {
//         const { name, image, category } = request.body 

//         if(!name && !image && !category[0] ){
//             return response.status(400).json({
//                 message : "Provide name, image, category",
//                 error : true,
//                 success : false
//             })
//         }

//         // Generate slug from name
//         const baseSlug = slugify(name, { 
//             lower: true, 
//             strict: true,
//             remove: /[*+~.()'"!:@]/g 
//         });

//         // Check if slug already exists
//         let finalSlug = baseSlug;
//         let counter = 1;
        
//         while (await SubCategoryModel.findOne({ slug: finalSlug })) {
//             finalSlug = `${baseSlug}-${counter}`;
//             counter++;
//         }

//         const payload = {
//             name,
//             image,
//             category,
//             slug: finalSlug
//         }

//         const createSubCategory = new SubCategoryModel(payload)
//         const save = await createSubCategory.save()

//         return response.json({
//             message : "Sub Category Created",
//             data : save,
//             error : false,
//             success : true
//         })

//     } catch (error) {
//         return response.status(500).json({
//             message : error.message || error,
//             error : true,
//             success : false
//         })
//     }
// }


// export const updateSubCategoryController = async(request,response)=>{
//     try {
//         const { _id, name, image, category } = request.body 

//         const checkSub = await SubCategoryModel.findById(_id)

//         if(!checkSub){
//             return response.status(400).json({
//                 message : "Check your _id",
//                 error : true,
//                 success : false
//             })
//         }

//         // If name is being updated, generate new slug
//         let updateData = { image, category };
//         if (name && name !== checkSub.name) {
//             const baseSlug = slugify(name, { 
//                 lower: true, 
//                 strict: true,
//                 remove: /[*+~.()'"!:@]/g 
//             });

//             let finalSlug = baseSlug;
//             let counter = 1;
            
//             while (await SubCategoryModel.findOne({ slug: finalSlug, _id: { $ne: _id } })) {
//                 finalSlug = `${baseSlug}-${counter}`;
//                 counter++;
//             }
            
//             updateData.name = name;
//             updateData.slug = finalSlug;
//         } else {
//             updateData.name = name;
//         }

//         const updateSubCategory = await SubCategoryModel.findByIdAndUpdate(
//             _id, 
//             updateData,
//             { new: true } // Return updated document
//         )

//         return response.json({
//             message : 'Updated Successfully',
//             data : updateSubCategory,
//             error : false,
//             success : true
//         })

//     } catch (error) {
//         return response.status(500).json({
//             message : error.message || error,
//             error : true,
//             success : false 
//         })
//     }
// }



// // Keep other functions (getSubCategoryController, updateSubCategoryController, etc.) the same
// // but update updateSubCategoryController to handle slug generation if name changes

// export const getSubCategoryController = async(request,response)=>{
//     try {
//         const data = await SubCategoryModel.find().sort({createdAt : -1}).populate('category')
//         return response.json({
//             message : "Sub Category data",
//             data : data,
//             error : false,
//             success : true
//         })
//     } catch (error) {
//         return response.status(500).json({
//             message : error.message || error,
//             error : true,
//             success : false
//         })
//     }
// }



// export const getSubCategoryByCategoryController = async (req, res) => {
//   try {
//     const { categoryId } = req.params;

//     if (!categoryId) {
//       return res.status(400).json({
//         message: "Category ID is required",
//         error: true,
//         success: false
//       });
//     }

//     const subCategories = await SubCategoryModel.find({
//       category: { $in: [categoryId] }
//     }).populate("category");

//     return res.json({
//       message: "Subcategories by Category",
//       data: subCategories,
//       success: true,
//       error: false
//     });
//   } catch (error) {
//     return res.status(500).json({
//       message: error.message || error,
//       error: true,
//       success: false
//     });
//   }
// };



// export const deleteSubCategoryController = async(request,response)=>{
//     try {
//         const { _id } = request.body 
//         console.log("Id",_id)
//         const deleteSub = await SubCategoryModel.findByIdAndDelete(_id)

//         return response.json({
//             message : "Delete successfully",
//             data : deleteSub,
//             error : false,
//             success : true
//         })
//     } catch (error) {
//         return response.status(500).json({
//             message : error.message || error,
//             error : true,
//             success : false
//         })
//     }
// }










// controllers/subCategory.controller.js
import SubCategoryModel from "../models/subCategory.model.js";
import ProductModel from "../models/product.model.js"; // For validation
import slugify from "slugify";
import { uploadImageToR2 } from "../utils/uploadImageR2.js";
import { deleteImageFromR2 } from "../utils/uploadImageR2.js";
import { attachImageSignedUrls } from "../utils/imageSignedUrlHelper.js";
import connectDB from "../config/connectDB.js";

export const AddSubCategoryController = async (request, response) => {
    try { // ✅ ADD THIS: Ensure database connection first
        await connectDB();
        const { name, description, category } = request.body;

        if (!name || !category || !category[0]) {
            return response.status(400).json({
                message: "Provide name and at least one category",
                error: true,
                success: false
            });
        }

        // 👇 Handle image upload to R2
        let uploadedImages = [];
        if (request.files?.images) {
            for (const imageFile of request.files.images) {
                const uploadResult = await uploadImageToR2(imageFile);
                uploadedImages.push(uploadResult);
            }
        }

        // Validate required fields including images
        if (!uploadedImages.length) {
            // Clean up uploaded images if validation fails
            if (uploadedImages.length > 0) {
                for (const image of uploadedImages) {
                    await deleteImageFromR2(image.key).catch(console.error);
                }
            }
            return response.status(400).json({
                message: "At least one image is required",
                error: true,
                success: false
            });
        }

        // Parse category array safely
        const parsedCategory = Array.isArray(category) ? category : JSON.parse(category);

        // Generate slug from name
        const baseSlug = slugify(name, { 
            lower: true, 
            strict: true,
            remove: /[*+~.()'"!:@]/g 
        });

        // Check if slug already exists
        let finalSlug = baseSlug;
        let counter = 1;
        
        while (await SubCategoryModel.findOne({ slug: finalSlug })) {
            finalSlug = `${baseSlug}-${counter}`;
            counter++;
        }

        const payload = {
            name,
            description: description || "",
            category: parsedCategory,
            image: uploadedImages,
            slug: finalSlug
        };

        const createSubCategory = new SubCategoryModel(payload);
        const savedSubCategory = await createSubCategory.save();

        // 👇 Generate signed URLs for response
        const subCategoryWithUrls = await attachImageSignedUrls(savedSubCategory.toObject());

        return response.json({
            message: "Sub Category Created Successfully",
            data: subCategoryWithUrls,
            error: false,
            success: true
        });

    } catch (error) {
        return response.status(500).json({
            message: error.message || error,
            error: true,
            success: false
        });
    }
};

export const updateSubCategoryController = async (request, response) => {
    try {  // ✅ ADD THIS: Ensure database connection first
        await connectDB();
        const { _id, name, description, category, deletedImages = [] } = request.body;

        if (!_id) {
            return response.status(400).json({
                message: "SubCategory ID is required",
                error: true,
                success: false
            });
        }

        const subCategory = await SubCategoryModel.findById(_id);
        if (!subCategory) {
            return response.status(404).json({
                message: "SubCategory not found",
                error: true,
                success: false
            });
        }

        // 👇 Handle image deletions first
        if (deletedImages.length > 0 && subCategory.image?.length) {
            const remainingImages = [];
            for (const image of subCategory.image) {
                if (deletedImages.includes(image.key)) {
                    try {
                        await deleteImageFromR2(image.key);
                        console.log(`Deleted subcategory image from R2: ${image.key}`);
                    } catch (err) {
                        console.warn("Failed to delete image from R2:", err.message);
                    }
                } else {
                    remainingImages.push(image);
                }
            }
            subCategory.image = remainingImages;
        }

        // 👇 Handle new image uploads
        let uploadedImages = [];
        if (request.files?.images) {
            for (const imageFile of request.files.images) {
                const uploadResult = await uploadImageToR2(imageFile);
                uploadedImages.push(uploadResult);
            }
        }

        // Prepare update data
        const updateData = {
            description: description || subCategory.description
        };

        // Update category if provided
        if (category) {
            const parsedCategory = Array.isArray(category) ? category : JSON.parse(category);
            updateData.category = parsedCategory;
        }

        // Update name and slug if name changed
        if (name && name !== subCategory.name) {
            updateData.name = name;
            
            const baseSlug = slugify(name, { 
                lower: true, 
                strict: true,
                remove: /[*+~.()'"!:@]/g 
            });

            let finalSlug = baseSlug;
            let counter = 1;
            
            while (await SubCategoryModel.findOne({ slug: finalSlug, _id: { $ne: _id } })) {
                finalSlug = `${baseSlug}-${counter}`;
                counter++;
            }
            
            updateData.slug = finalSlug;
        }

        // Combine existing and new images
        if (uploadedImages.length > 0) {
            updateData.image = [...subCategory.image, ...uploadedImages];
        }

        // Apply all updates
        Object.assign(subCategory, updateData);
        const updatedSubCategory = await subCategory.save();

        // 👇 Generate signed URLs for response
        const subCategoryWithUrls = await attachImageSignedUrls(updatedSubCategory.toObject());

        return response.json({
            message: 'Updated Successfully',
            data: subCategoryWithUrls,
            error: false,
            success: true
        });

    } catch (error) {
        return response.status(500).json({
            message: error.message || error,
            error: true,
            success: false 
        });
    }
};

export const getSubCategoryController = async (request, response) => {
    try {  // ✅ ADD THIS: Ensure database connection first
        await connectDB();
        const data = await SubCategoryModel.find()
            .sort({ createdAt: -1 })
            .populate('category')
            .lean();

        // 👇 Generate signed URLs for all subcategories
        const dataWithUrls = await Promise.all(
            data.map(async (subCategory) => {
                if (subCategory.image && Array.isArray(subCategory.image)) {
                    return await attachImageSignedUrls(subCategory);
                }
                return subCategory;
            })
        );

        return response.json({
            message: "Sub Category data",
            data: dataWithUrls,
            error: false,
            success: true
        });
    } catch (error) {
        return response.status(500).json({
            message: error.message || error,
            error: true,
            success: false
        });
    }
};

export const getSubCategoryByCategoryController = async (req, res) => {
    try {  // ✅ ADD THIS: Ensure database connection first
        await connectDB();
        const { categoryId } = req.params;

        if (!categoryId) {
            return res.status(400).json({
                message: "Category ID is required",
                error: true,
                success: false
            });
        }

        const subCategories = await SubCategoryModel.find({
            category: { $in: [categoryId] }
        })
        .populate("category")
        .lean();

        // 👇 Generate signed URLs for subcategories
        const subCategoriesWithUrls = await Promise.all(
            subCategories.map(async (subCat) => {
                if (subCat.image && Array.isArray(subCat.image)) {
                    return await attachImageSignedUrls(subCat);
                }
                return subCat;
            })
        );

        return res.json({
            message: "Subcategories by Category",
            data: subCategoriesWithUrls,
            success: true,
            error: false
        });
    } catch (error) {
        return res.status(500).json({
            message: error.message || error,
            error: true,
            success: false
        });
    }
};

export const deleteSubCategoryController = async (request, response) => {
    try {  // ✅ ADD THIS: Ensure database connection first
        await connectDB();
        const { _id } = request.body;

        if (!_id) {
            return response.status(400).json({
                message: "SubCategory ID is required",
                error: true,
                success: false
            });
        }

        const subCategory = await SubCategoryModel.findById(_id);
        if (!subCategory) {
            return response.status(404).json({
                message: "SubCategory not found",
                error: true,
                success: false
            });
        }

        // Check if subcategory is used in products
        const productCount = await ProductModel.countDocuments({
            subCategory: { $in: [_id] }
        });

        if (productCount > 0) {
            return response.status(400).json({
                message: "Cannot delete subcategory. It is being used by products.",
                error: true,
                success: false
            });
        }

        // 👇 Delete all images from R2
        if (subCategory.image && Array.isArray(subCategory.image)) {
            for (const image of subCategory.image) {
                if (image.key) {
                    try {
                        await deleteImageFromR2(image.key);
                        console.log(`Deleted subcategory image from R2: ${image.key}`);
                    } catch (err) {
                        console.error(`Failed to delete image ${image.key} from R2:`, err);
                    }
                }
            }
        }

        const deleteSub = await SubCategoryModel.findByIdAndDelete(_id);

        return response.json({
            message: "Subcategory deleted successfully",
            data: deleteSub,
            error: false,
            success: true
        });

    } catch (error) {
        return response.status(500).json({
            message: error.message || error,
            error: true,
            success: false
        });
    }
};

