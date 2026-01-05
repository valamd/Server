// import { Router } from 'express'
// import auth from '../middleware/auth.js'
// import { AddCategoryController, deleteCategoryController, getCategoryController, updateCategoryController } from '../controllers/category.controller.js'

// const categoryRouter = Router()

// categoryRouter.post("/add-category",auth,AddCategoryController)
// categoryRouter.get('/get',getCategoryController)
// categoryRouter.put('/update',auth,updateCategoryController)
// categoryRouter.delete("/delete",auth,deleteCategoryController)

// export default categoryRouter







import { Router } from 'express'
import auth from '../middleware/auth.js'
import { admin } from '../middleware/Admin.js'
import { 
    AddCategoryController, 
    deleteCategoryController, 
    getCategoryController, 
    updateCategoryController 
} from '../controllers/category.controller.js'
import multer from "multer";

const categoryRouter = Router()
const upload = multer({ 
    storage: multer.memoryStorage(), 
    limits: { fileSize: 50 * 1024 * 1024 } // 50MB limit
});

// 👇 UPDATED ROUTES WITH IMAGE UPLOAD
categoryRouter.post(
    "/add-category",
    auth,
    admin,
    upload.fields([
        { name: "images", maxCount: 10 } // Allow multiple images
    ]),
    AddCategoryController
);

categoryRouter.get('/get', getCategoryController);

categoryRouter.put(
    '/update',
    auth,
    admin,
    upload.fields([
        { name: "images", maxCount: 10 } // Allow multiple images for update
    ]),
    updateCategoryController
);

categoryRouter.delete("/delete", auth, admin, deleteCategoryController);

export default categoryRouter