


// import { Router } from 'express';
// import { 
//     registerUserController,
//     loginController,
//     logoutController,
//     uploadAvatar,
//     updateUserDetails,
//     refreshToken,
//     userDetails,
//     sendOtpController, 
//     verifyOtpController,
//     googleAuthController,
//     googleAuthCallbackController,
//     oauthSuccessController,
//     removeAvatar
// } from '../controllers/user.controller.js';
// import auth from '../middleware/auth.js';
// import multer from 'multer';

// const userRouter = Router();


// const upload = multer({ 
//     storage: multer.memoryStorage(), 
//     limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit for images
// });

// // OAuth Routes
// userRouter.get('/oauth/google', googleAuthController);
// userRouter.get('/oauth/google/callback', googleAuthCallbackController);
// userRouter.get('/oauth/success', auth, oauthSuccessController);

// // Existing routes
// userRouter.post('/send-otp', sendOtpController);
// userRouter.post('/verify-otp', verifyOtpController);
// userRouter.post('/register', registerUserController);
// userRouter.post('/login', loginController);
// userRouter.get('/logout', auth, logoutController);

// // Image routes with R2 upload
// userRouter.put('/upload-avatar', auth, upload.single('images'), uploadAvatar);
// userRouter.delete('/remove-avatar', auth, removeAvatar);

// userRouter.put('/update-user', auth, updateUserDetails);
// userRouter.post('/refresh-token', refreshToken);
// userRouter.get('/user-details', auth, userDetails);

// export default userRouter;





import { Router } from 'express';
import { 
    registerUserController,
    loginController,
    logoutController,
    uploadAvatar,
    updateUserDetails,
    refreshToken,
    userDetails,
    sendOtpController, 
    verifyOtpController,
    googleAuthController,
    googleAuthCallbackController,
    oauthSuccessController,
    removeAvatar,
    updateUserPreferences, // 👈 ADD THIS
    getUserPreferences     // 👈 ADD THIS
} from '../controllers/user.controller.js';
import auth from '../middleware/auth.js';
import multer from 'multer';

const userRouter = Router();

const upload = multer({ 
    storage: multer.memoryStorage(), 
    limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit for images
});

// OAuth Routes
userRouter.get('/oauth/google', googleAuthController);
userRouter.get('/oauth/google/callback', googleAuthCallbackController);
userRouter.get('/oauth/success', auth, oauthSuccessController);

// Existing routes
userRouter.post('/send-otp', sendOtpController);
userRouter.post('/verify-otp', verifyOtpController);
userRouter.post('/register', registerUserController);
userRouter.post('/login', loginController);
userRouter.get('/logout', auth, logoutController);

// 👇 ADD THESE NEW ROUTES FOR PREFERENCES
userRouter.get('/preferences', auth, getUserPreferences);
userRouter.put('/preferences', auth, updateUserPreferences);

// Image routes with R2 upload
userRouter.put('/upload-avatar', auth, upload.single('images'), uploadAvatar);
userRouter.delete('/remove-avatar', auth, removeAvatar);

userRouter.put('/update-user', auth, updateUserDetails);
userRouter.post('/refresh-token', refreshToken);
userRouter.get('/user-details', auth, userDetails);

export default userRouter;