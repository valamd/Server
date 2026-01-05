
// import CategoryModel from "../models/category.model.js";
// import SubCategoryModel from "../models/subCategory.model.js";
// import ProductModel from "../models/product.model.js";
// import slugify from "slugify";

// export const AddCategoryController = async (request, response) => {
//     try {
//         const { name, image } = request.body 

//         if(!name || !image){
//             return response.status(400).json({
//                 message : "Enter required fields",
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
        
//         while (await CategoryModel.findOne({ slug: finalSlug })) {
//             finalSlug = `${baseSlug}-${counter}`;
//             counter++;
//         }

//         const addCategory = new CategoryModel({
//             name,
//             image,
//             slug: finalSlug  // Add slug to payload
//         });

//         const saveCategory = await addCategory.save();

//         if (!saveCategory) {
//             return response.status(500).json({
//                 message: "Not Created",
//                 error: true,
//                 success: false
//             });
//         }

//         return response.json({
//             message: "Add Category",
//             data: saveCategory,
//             success: true,
//             error: false
//         });

//     } catch (error) {
//         return response.status(500).json({
//             message: error.message || error,
//             error: true,
//             success: false 
//         });
//     }
// }

// export const updateCategoryController = async (request, response) => {
//     try {
//         const { _id, name, image } = request.body 

//         const category = await CategoryModel.findById(_id);
//         if (!category) {
//             return response.status(404).json({
//                 message: "Category not found",
//                 error: true,
//                 success: false
//             });
//         }

//         // If name is being updated, generate new slug
//         let updateData = {
//             name, 
//             image 
//         };

//         if (name && name !== category.name) {
//             const baseSlug = slugify(name, { 
//                 lower: true, 
//                 strict: true,
//                 remove: /[*+~.()'"!:@]/g 
//             });

//             let finalSlug = baseSlug;
//             let counter = 1;
            
//             while (await CategoryModel.findOne({ slug: finalSlug, _id: { $ne: _id } })) {
//                 finalSlug = `${baseSlug}-${counter}`;
//                 counter++;
//             }
            
//             updateData.slug = finalSlug;
//         }

//         const update = await CategoryModel.findByIdAndUpdate(
//             _id,
//             updateData,
//             { new: true } // Return updated document
//         );

//         return response.json({
//             message: "Updated Category",
//             success: true,
//             error: false,
//             data: update
//         });
//     } catch (error) {
//         return response.status(500).json({
//             message: error.message || error,
//             error: true,
//             success: false
//         });
//     }
// }
// export const getCategoryController = async(request,response)=>{
//     try {
        
//         const data = await CategoryModel.find().sort({ createdAt : -1 })

//         return response.json({
//             data : data,
//             error : false,
//             success : true
//         })
//     } catch (error) {
//         return response.status(500).json({
//             message : error.messsage || error,
//             error : true,
//             success : false
//         })
//     }
// }


// export const deleteCategoryController = async(request,response)=>{
//     try {
//         const { _id } = request.body 

//         const checkSubCategory = await SubCategoryModel.find({
//             category : {
//                 "$in" : [ _id ]
//             }
//         }).countDocuments()

//         const checkProduct = await ProductModel.find({
//             category : {
//                 "$in" : [ _id ]
//             }
//         }).countDocuments()

//         if(checkSubCategory >  0 || checkProduct > 0 ){
//             return response.status(400).json({
//                 message : "Category is already use can't delete",
//                 error : true,
//                 success : false
//             })
//         }

//         const deleteCategory = await CategoryModel.deleteOne({ _id : _id})

//         return response.json({
//             message : "Delete category successfully",
//             data : deleteCategory,
//             error : false,
//             success : true
//         })

//     } catch (error) {
//        return response.status(500).json({
//             message : error.message || error,
//             success : false,
//             error : true
//        }) 
//     }
// }











import CategoryModel from "../models/category.model.js";
import SubCategoryModel from "../models/subCategory.model.js";
import ProductModel from "../models/product.model.js";
import slugify from "slugify";
import { uploadImageToR2 } from "../utils/uploadImageR2.js";
import { deleteImageFromR2 } from "../utils/uploadImageR2.js";
import { attachImageSignedUrls } from "../utils/imageSignedUrlHelper.js";
import connectDB from "../config/connectDB.js";

export const AddCategoryController = async (request, response) => {
    try {  // ✅ ADD THIS: Ensure database connection first
        await connectDB();
        const { name, description } = request.body;

        if (!name) {
            return response.status(400).json({
                message: "Name is required",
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

        // Generate slug from name
        const baseSlug = slugify(name, { 
            lower: true, 
            strict: true,
            remove: /[*+~.()'"!:@]/g 
        });

        // Check if slug already exists
        let finalSlug = baseSlug;
        let counter = 1;
        
        while (await CategoryModel.findOne({ slug: finalSlug })) {
            finalSlug = `${baseSlug}-${counter}`;
            counter++;
        }

        const addCategory = new CategoryModel({
            name,
            description: description || "",
            image: uploadedImages, // 👈 Store image objects, not just URL string
            slug: finalSlug
        });

        const saveCategory = await addCategory.save();

        // 👇 Generate signed URLs for response
        const categoryWithUrls = await attachImageSignedUrls(saveCategory.toObject());

        return response.json({
            message: "Category added successfully",
            data: categoryWithUrls,
            success: true,
            error: false
        });

    } catch (error) {
        return response.status(500).json({
            message: error.message || error,
            error: true,
            success: false 
        });
    }
}

export const updateCategoryController = async (request, response) => {
    try {  // ✅ ADD THIS: Ensure database connection first
        await connectDB();
        const { _id, name, description, deletedImages = [] } = request.body;

        if (!_id) {
            return response.status(400).json({
                message: "Category ID is required",
                error: true,
                success: false
            });
        }

        const category = await CategoryModel.findById(_id);
        if (!category) {
            return response.status(404).json({
                message: "Category not found",
                error: true,
                success: false
            });
        }

        // 👇 Handle image deletions first
        if (deletedImages.length > 0 && category.image?.length) {
            const remainingImages = [];
            for (const image of category.image) {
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
            category.image = remainingImages;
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
            description: description || category.description
        };

        // Update name and slug if name changed
        if (name && name !== category.name) {
            updateData.name = name;
            
            const baseSlug = slugify(name, { 
                lower: true, 
                strict: true,
                remove: /[*+~.()'"!:@]/g 
            });

            let finalSlug = baseSlug;
            let counter = 1;
            
            while (await CategoryModel.findOne({ slug: finalSlug, _id: { $ne: _id } })) {
                finalSlug = `${baseSlug}-${counter}`;
                counter++;
            }
            
            updateData.slug = finalSlug;
        }

        // Combine existing and new images
        if (uploadedImages.length > 0) {
            updateData.image = [...category.image, ...uploadedImages];
        }

        const updatedCategory = await CategoryModel.findByIdAndUpdate(
            _id,
            updateData,
            { new: true }
        );

        // 👇 Generate signed URLs for response
        const categoryWithUrls = await attachImageSignedUrls(updatedCategory.toObject());

        return response.json({
            message: "Category updated successfully",
            success: true,
            error: false,
            data: categoryWithUrls
        });
    } catch (error) {
        return response.status(500).json({
            message: error.message || error,
            error: true,
            success: false
        });
    }
}

// export const getCategoryController = async (request, response) => {
//     try {
//         const categories = await CategoryModel.find().sort({ createdAt: -1 }).lean();

//         // 👇 Generate signed URLs for all categories
//         const categoriesWithUrls = await Promise.all(
//             categories.map(async (category) => {
//                 return await attachImageSignedUrls(category);
//             })
//         );

//         return response.json({
//             data: categoriesWithUrls,
//             error: false,
//             success: true
//         });
//     } catch (error) {
//         return response.status(500).json({
//             message: error.message || error,
//             error: true,
//             success: false
//         });
//     }
// }
export const getCategoryController = async (request, response) => {
    try {  // ✅ ADD THIS: Ensure database connection first
        await connectDB();
        // ✅ Ensure database connection first
        await connectDB();
        
        const categories = await CategoryModel.find().sort({ createdAt: -1 }).lean();

        // 👇 Generate signed URLs for all categories
        const categoriesWithUrls = await Promise.all(
            categories.map(async (category) => {
                return await attachImageSignedUrls(category);
            })
        );

        return response.json({
            data: categoriesWithUrls,
            error: false,
            success: true
        });
    } catch (error) {
        console.error('Category fetch error:', error);
        return response.status(500).json({
            message: error.message || error,
            error: true,
            success: false
        });
    }
};
export const deleteCategoryController = async (request, response) => {
    try {  // ✅ ADD THIS: Ensure database connection first
        await connectDB();
        const { _id } = request.body;

        if (!_id) {
            return response.status(400).json({
                message: "Category ID is required",
                error: true,
                success: false
            });
        }

        const checkSubCategory = await SubCategoryModel.find({
            category: { "$in": [_id] }
        }).countDocuments();

        const checkProduct = await ProductModel.find({
            category: { "$in": [_id] }
        }).countDocuments();

        if (checkSubCategory > 0 || checkProduct > 0) {
            return response.status(400).json({
                message: "Category is already in use and cannot be deleted",
                error: true,
                success: false
            });
        }

        const category = await CategoryModel.findById(_id);
        if (!category) {
            return response.status(404).json({
                message: "Category not found",
                error: true,
                success: false
            });
        }

        // 👇 Delete all images from R2
        if (category.image && Array.isArray(category.image)) {
            for (const image of category.image) {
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

        const deleteCategory = await CategoryModel.findByIdAndDelete(_id);

        return response.json({
            message: "Category deleted successfully",
            data: deleteCategory,
            error: false,
            success: true
        });

    } catch (error) {
        return response.status(500).json({
            message: error.message || error,
            success: false,
            error: true
        });
    }
}