

import { Router } from 'express';
import auth from '../middleware/auth.js';
import uploadImageController from '../controllers/uploadImage.controller.js';
import upload from '../middleware/multer.js';

const uploadimg = Router();

// Image Upload Route - using R2 instead of Cloudinary
uploadimg.post("/upload/image", auth, upload.single("image"), uploadImageController);

export default uploadimg;