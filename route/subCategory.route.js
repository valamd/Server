import { Router } from "express";
import auth from "../middleware/auth.js";
import { getSubCategoryByCategoryController,AddSubCategoryController, deleteSubCategoryController, getSubCategoryController, updateSubCategoryController } from "../controllers/subCategory.controller.js";
import multer from "multer";
import { admin } from '../middleware/Admin.js'

const subCategoryRouter = Router();
const upload = multer({ 
    storage: multer.memoryStorage(), 
    limits: { fileSize: 50 * 1024 * 1024 } // 50MB limit
});


subCategoryRouter.post(
    '/create',
    auth,
    admin,
    upload.fields([
        { name: "images", maxCount: 10 } // Allow multiple images
    ]),
    AddSubCategoryController
);


subCategoryRouter.get('/get',getSubCategoryController)


subCategoryRouter.put(
    '/update',
    auth,
    admin,
    upload.fields([
        { name: "images", maxCount: 10 } // Allow multiple images for update
    ]),
    updateSubCategoryController
);


subCategoryRouter.delete('/delete', auth, admin, deleteSubCategoryController);
subCategoryRouter.get("/get/:categoryId", getSubCategoryByCategoryController);


export default subCategoryRouter