


import uploadImageR2 from "../utils/uploadImageR2.js";
import { attachSignedUrlToImage } from "../utils/attachSignedUrlToImage.js"; 
// You'll create this
import { v4 as uuidv4 } from "uuid";
import connectDB from "../config/connectDB.js";

const uploadImageController = async (request, response) => {
  try {  // ✅ ADD THIS: Ensure database connection first
        await connectDB();
    const file = request.file;

    if (!file) {
      return response.status(400).json({
        message: "No image file provided",
        error: true,
        success: false
      });
    }

    // Upload image to R2
    const uploadResult = await uploadImageR2(file);
    
    // Attach signed URL for immediate access
    const resultWithUrl = await attachSignedUrlToImage(uploadResult);

    return response.json({
      message: "Upload done",
      data: resultWithUrl,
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

export default uploadImageController;