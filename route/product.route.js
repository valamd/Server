






import { Router } from 'express'
import auth from '../middleware/auth.js'
import { createProductController,getProductController,getProductByCategory,getProductByCategoryAndSubCategory,getProductDetails,updateProductDetails,deleteProductDetails,searchProduct,getRandomProducts,getAvailableProducts,getLatestProducts,getSimilarProducts } from '../controllers/product.controller.js'
import { admin } from '../middleware/Admin.js'
import multer from "multer";
import { 
  uploadProductImagesController, 
  deleteProductImageController 
} from '../controllers/imageUpload.controller.js'
const productRouter = Router()
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 300 * 1024 * 1024 }
});


productRouter.post(
  "/create",
  auth,
  admin,
  upload.fields([
    { name: "file", maxCount: 1 },   // 3D model
    { name: "files", maxCount: 9 },  // additional ZIP files
    { name: "images", maxCount: 20 } // product images - increased limit
  ]),
  createProductController
);

// NEW: Image upload routes
// NEW: Dedicated image upload routes
productRouter.post(
  "/upload/image",
  auth,
  admin,
  upload.array("images", 20),
  uploadProductImagesController
);


// product.routes.js
productRouter.get('/details', getProductDetails);



 productRouter.get('/get',getProductController)



productRouter.put(
  "/update-product-details",
  auth,
  admin,
  upload.fields([
    { name: "file", maxCount: 1 },   // 3D model file
    { name: "files", maxCount: 9 },  // additional ZIP files
    { name: "images", maxCount: 25 } // product images - increased limit
  ]),
  updateProductDetails
);
 
productRouter.post("/get-product-by-category",getProductByCategory)
productRouter.post('/get-pruduct-by-category-and-subcategory',getProductByCategoryAndSubCategory)
 


productRouter.delete(
  "/upload/image/:productId/:imageKey",
  auth,
  admin,
  deleteProductImageController
);


 productRouter.delete('/delete-product',auth,admin,deleteProductDetails)


 productRouter.post('/search-product',searchProduct)

 productRouter.get('/get-random-products', getRandomProducts)

 productRouter.get('/get-available-products', getAvailableProducts);

 productRouter.get('/get-latest-products', getLatestProducts);
 
productRouter.post('/get-similar-products', getSimilarProducts);




 

export default productRouter


