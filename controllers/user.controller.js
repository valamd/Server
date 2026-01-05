

// import sendEmail from '../config/sendEmail.js'
import UserModel from '../models/user.model.js'
import bcryptjs from 'bcryptjs'
import generatedAccessToken from '../utils/generatedAccessToken.js'
import generatedRefreshToken from '../utils/generatedRefreshToken.js'
import uploadImageClodinary from '../utils/uploadImageClodinary.js'
import jwt from 'jsonwebtoken'

import { generateOtp, verifyOtp } from "../config/awsaes.js";
import sendSmsOrEmail from "../utils/sendSmsOrEmail.js"; // your existing email/SMS util

import passport from 'passport';
import connectDB from '../config/connectDB.js'

// Add this to your user.routes.js file



import { uploadImageToR2 } from "../utils/uploadImageR2.js";
import { deleteImageFromR2 } from "../utils/uploadImageR2.js";
import { attachImageSignedUrls } from "../utils/imageSignedUrlHelper.js";














// Add these new controller functions:

// Update user preferences (including theme)
export async function updateUserPreferences(request, response) {
    try { // ✅ ADD THIS: Ensure database connection first
        await connectDB();
        const userId = request.userId;
        const { theme, language, notifications } = request.body;

        // Build update object dynamically
        const updateFields = {};
        if (theme) updateFields['preferences.theme'] = theme;
        if (language) updateFields['preferences.language'] = language;
        if (notifications) {
            if (notifications.email !== undefined) updateFields['preferences.notifications.email'] = notifications.email;
            if (notifications.sms !== undefined) updateFields['preferences.notifications.sms'] = notifications.sms;
        }

        const updatedUser = await UserModel.findByIdAndUpdate(
            userId,
            { $set: updateFields },
            { new: true, runValidators: true }
        ).select('-password -refresh_token').lean();

        if (!updatedUser) {
            return response.status(404).json({
                message: 'User not found',
                error: true,
                success: false
            });
        }

        // Generate signed URLs for images
        const userWithUrls = await attachImageSignedUrls(updatedUser);

        return response.json({
            message: 'Preferences updated successfully',
            data: userWithUrls,
            error: false,
            success: true
        });
    } catch (error) {
        console.error("Update preferences error:", error);
        return response.status(500).json({
            message: error.message || "Failed to update preferences",
            error: true,
            success: false
        });
    }
}

// Get user preferences
export async function getUserPreferences(request, response) {
    try { // ✅ ADD THIS: Ensure database connection first
        await connectDB();
        const userId = request.userId;
        const user = await UserModel.findById(userId).select('preferences').lean();

        if (!user) {
            return response.status(404).json({
                message: 'User not found',
                error: true,
                success: false
            });
        }

        return response.json({
            message: 'User preferences',
            data: user.preferences || {},
            error: false,
            success: true
        });
    } catch (error) {
        return response.status(500).json({
            message: "Something went wrong",
            error: true,
            success: false
        });
    }
}











import { getGeo } from "../utils/getGeo.js";







    




// Get login user details
// export async function userDetails(request, response) {
//     try {  // ✅ ADD THIS: Ensure database connection first
//         await connectDB();
//         const userId = request.userId;
//         const user = await UserModel.findById(userId).select('-password -refresh_token').lean();

//         if (!user) {
//             return response.status(404).json({
//                 message: 'User not found',
//                 error: true,
//                 success: false
//             });
//         }

//         // Ensure preferences object exists (backward compatibility)
//         if (!user.preferences) {
//             user.preferences = {
//                 theme: 'auto',
//                 language: 'en',
//                 notifications: {
//                     email: true,
//                     sms: false
//                 }
//             };
//         }

//         // Generate signed URLs for images
//         const userWithUrls = await attachImageSignedUrls(user);

//         return response.json({
//             message: 'User details',
//             data: userWithUrls,
//             error: false,
//             success: true
//         });
//     } catch (error) {
//         console.error("User details error:", error);
//         return response.status(500).json({
//             message: "Something went wrong",
//             error: true,
//             success: false
//         });
//     }
// }

export async function userDetails(request, response) {
  try {
    await connectDB();

    // ✅ ADD THIS LINE
    const geo = getGeo(request);
    console.log("GEO in userDetails:", geo);

    const userId = request.userId;
    const user = await UserModel.findById(userId)
      .select('-password -refresh_token')
      .lean();

    if (!user) {
      return response.status(404).json({
        message: 'User not found',
        error: true,
        success: false
      });
    }

    if (!user.preferences) {
      user.preferences = {
        theme: 'auto',
        language: 'en',
        notifications: {
          email: true,
          sms: false
        }
      };
    }

    const userWithUrls = await attachImageSignedUrls(user);

    return response.json({
      message: 'User details',
      data: userWithUrls,

      // ✅ TEMPORARY: return geo so you can see it
      geo,

      error: false,
      success: true
    });
  } catch (error) {
    console.error("User details error:", error);
    return response.status(500).json({
      message: "Something went wrong",
      error: true,
      success: false
    });
  }
}


export async function updateUserDetails(req, res) {
    try {  // ✅ ADD THIS: Ensure database connection first
        await connectDB();
        const userId = req.userId;
        const { name, mobile, password } = req.body;

        const updateFields = {};

        // Name
        if (name) updateFields.name = name.trim();

        // Mobile (optional formatting)
        if (mobile) {
            const digitsOnly = mobile.replace(/\D/g, ''); // remove non-digit characters
            if (digitsOnly.length < 6 || digitsOnly.length > 15) {
                return res.status(400).json({
                    message: "Invalid mobile number format.",
                    error: true,
                    success: false,
                });
            }
            updateFields.mobile = `+${digitsOnly}`;
        }

        // Password (if provided)
        if (password) {
            const salt = await bcryptjs.genSalt(10);
            updateFields.password = await bcryptjs.hash(password, salt);
        }

        // Update user
        const updatedUser = await UserModel.findByIdAndUpdate(
            userId,
            { $set: updateFields },
            { new: true, runValidators: true }
        ).select('-password').lean();

        // Generate signed URLs for images
        const userWithUrls = await attachImageSignedUrls(updatedUser);

        return res.status(200).json({
            message: "Profile updated successfully.",
            error: false,
            success: true,
            data: userWithUrls,
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({
                message: "Duplicate entry for email or mobile.",
                error: true,
                success: false,
            });
        }

        console.error("Update user error:", error);
        return res.status(500).json({
            message: error.message || "Something went wrong.",
            error: true,
            success: false,
        });
    }
}

// Upload image with R2 storage
export async function uploadAvatar(request, response) {
    try {  // ✅ ADD THIS: Ensure database connection first
        await connectDB();
        const userId = request.userId;
        
        if (!request.file) {
            return response.status(400).json({
                message: "No image file provided",
                error: true,
                success: false
            });
        }

        // Upload image to R2
        const uploadResult = await uploadImageToR2(request.file);

        // Prepare new image object
        const newImage = [{
            ...uploadResult,
            isPrimary: true
        }];

        // Get current user to handle existing image cleanup
        const currentUser = await UserModel.findById(userId);
        
        // Delete old images from R2
        if (currentUser.image && currentUser.image.length > 0) {
            for (const oldImage of currentUser.image) {
                try {
                    await deleteImageFromR2(oldImage.key);
                    console.log(`Deleted old image from R2: ${oldImage.key}`);
                } catch (err) {
                    console.warn("Failed to delete old image from R2:", err.message);
                }
            }
        }

        // Update user with new image (replace all existing images)
        const updateUser = await UserModel.findByIdAndUpdate(
            userId,
            {
                image: newImage // Replace with new single image
            },
            { new: true }
        ).select('-password').lean();

        // Generate signed URL for response
        const userWithUrls = await attachImageSignedUrls(updateUser);

        return response.json({
            message: "Profile picture uploaded successfully",
            success: true,
            error: false,
            data: userWithUrls
        });

    } catch (error) {
        return response.status(500).json({
            message: error.message || error,
            error: true,
            success: false
        });
    }
}

// Remove image with R2 cleanup
export async function removeAvatar(request, response) {
    try {  // ✅ ADD THIS: Ensure database connection first
        await connectDB();
        const userId = request.userId;
        
        // Get current user to handle image cleanup
        const currentUser = await UserModel.findById(userId);
        
        // Delete images from R2
        if (currentUser.image && currentUser.image.length > 0) {
            for (const image of currentUser.image) {
                try {
                    await deleteImageFromR2(image.key);
                    console.log(`Deleted image from R2: ${image.key}`);
                } catch (err) {
                    console.warn("Failed to delete image from R2:", err.message);
                }
            }
        }

        // Update user to remove image (set to empty array)
        const updateUser = await UserModel.findByIdAndUpdate(
            userId,
            { 
                image: [] // Clear image array
            },
            { new: true }
        ).select('-password').lean();

        return response.json({
            message: "Profile picture removed successfully",
            success: true,
            error: false,
            data: updateUser
        });

    } catch (error) {
        return response.status(500).json({
            message: error.message || error,
            error: true,
            success: false
        });
    }
}
























// Google OAuth Initiation
export async function googleAuthController(req, res) {
  try {  // ✅ ADD THIS: Ensure database connection first
        await connectDB();
    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?` +
      `client_id=${process.env.GOOGLE_CLIENT_ID}` +
      `&redirect_uri=${process.env.GOOGLE_REDIRECT_URI}` + // Should be backend URL
      `&response_type=code` +
      `&scope=profile email` +
      `&access_type=offline` +
      `&prompt=consent`;
    
    res.json({
      success: true,
      authUrl
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
      error: true,
      success: false
    });
  }
}

// Google OAuth Callback
export async function googleAuthCallbackController(req, res, next) {
  passport.authenticate('google', { session: false }, async (err, user) => {
    try {  // ✅ ADD THIS: Ensure database connection first
        await connectDB();
      if (err || !user) {
        return res.redirect(`${process.env.FRONTEND_URL}/login?error=oauth_failed`);
      }

      // Generate tokens
      const accessToken = await generatedAccessToken(user._id);
      const refreshToken = await generatedRefreshToken(user._id);

      // Set cookies
      const cookiesOption = {
        httpOnly: true,
        secure: true,
        sameSite: "None",
        maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
      };

      res.cookie('accessToken', accessToken, cookiesOption);
      res.cookie('refreshToken', refreshToken, cookiesOption);

      // Redirect to frontend with success
      res.redirect(`${process.env.FRONTEND_URL}/oauth/success?token=${accessToken}&refreshToken=${refreshToken}`);
      
    } catch (error) {
      console.error('OAuth callback error:', error);
      res.redirect(`${process.env.FRONTEND_URL}/login?error=server_error`);
    }
  })(req, res, next);
}
// OAuth Success Handler (for API calls)
// OAuth Success Handler (for API calls)
export async function oauthSuccessController(req, res) {
  try {  // ✅ ADD THIS: Ensure database connection first
        await connectDB();
    const user = await UserModel.findById(req.user._id).select('-password -refresh_token');
    
    // Ensure preferences exist for OAuth users
    if (!user.preferences) {
      await UserModel.findByIdAndUpdate(user._id, {
        preferences: {
          theme: 'auto',
          language: 'en',
          notifications: { email: true, sms: false }
        }
      });
    }

    const accessToken = await generatedAccessToken(user._id);
    const refreshToken = await generatedRefreshToken(user._id);

    const cookiesOption = {
      httpOnly: true,
      secure: true,
      sameSite: "None"
    };

    res.cookie('accessToken', accessToken, cookiesOption);
    res.cookie('refreshToken', refreshToken, cookiesOption);

    const userWithUrls = await attachImageSignedUrls(user.toObject());

    res.json({
      message: "Google login successful",
      error: false,
      success: true,
      data: {
        user: userWithUrls,  // 👈 INCLUDE FULL USER DATA WITH PREFERENCES
        accessToken,
        refreshToken
      }
    });
  } catch (error) {
    console.error("OAuth success error:", error);
    res.status(500).json({
      message: error.message,
      error: true,
      success: false
    });
  }
}

export async function registerUserController(request, response) {
  try {  // ✅ ADD THIS: Ensure database connection first
        await connectDB();
    const { name, email, password } = request.body

    // Check if fields are filled
    if (!name || !email || !password) {
      return response.status(400).json({
        message: "Please provide name, email, and password",
        error: true,
        success: false,
      })
    }

    // Check if user already exists
    const existingUser = await UserModel.findOne({ email })
    if (existingUser) {
      return response.status(400).json({
        message: "Email already registered",
        error: true,
        success: false,
      })
    }

    // Hash password
    const salt = await bcryptjs.genSalt(10)
    const hashPassword = await bcryptjs.hash(password, salt)

    // 👇 ADD DEFAULT PREFERENCES HERE
    // Save user with default preferences
    const newUser = new UserModel({
      name,
      email,
      password: hashPassword,
      preferences: {  // 👈 ADD THIS
        theme: 'auto',
        language: 'en',
        notifications: {
          email: true,
          sms: false
        }
      }
    })

    const savedUser = await newUser.save()

    // Generate tokens for immediate login
    const accesstoken = await generatedAccessToken(savedUser._id)
    const refreshToken = await generatedRefreshToken(savedUser._id)

    // Update user with refresh token
    await UserModel.findByIdAndUpdate(savedUser._id, {
      refresh_token: refreshToken,
      last_login_date: new Date()
    })

    const cookiesOption = {
      httpOnly: true,
      secure: true,
      sameSite: "None"
    }
    response.cookie('accessToken', accesstoken, cookiesOption)
    response.cookie('refreshToken', refreshToken, cookiesOption)

    // Remove password from response
    const userResponse = await UserModel.findById(savedUser._id).select('-password -refresh_token').lean()

    return response.status(201).json({
      message: "User registered successfully",
      error: false,
      success: true,
      data: {
        user: userResponse,
        accesstoken,
        refreshToken
      },
    })
  } catch (error) {
    console.error("Registration error:", error);
    return response.status(500).json({
      message: error.message || "Internal server error",
      error: true,
      success: false,
    })
  }
}

//login controller
export async function loginController(request, response) {
    try {  // ✅ ADD THIS: Ensure database connection first
        await connectDB();
        const { email, password } = request.body

        if (!email || !password) {
            return response.status(400).json({
                message: "provide email, password",
                error: true,
                success: false
            })
        }

        const user = await UserModel.findOne({ email })

        if (!user) {
            return response.status(400).json({
                message: "User not registered",
                error: true,
                success: false
            })
        }

        if (user.status !== "Active") {
            return response.status(400).json({
                message: "Contact to Admin",
                error: true,
                success: false
            })
        }

        const checkPassword = await bcryptjs.compare(password, user.password)

        if (!checkPassword) {
            return response.status(400).json({
                message: "Check your password",
                error: true,
                success: false
            })
        }

        const accesstoken = await generatedAccessToken(user._id)
        const refreshToken = await generatedRefreshToken(user._id)

        const updateUser = await UserModel.findByIdAndUpdate(user?._id, {
            last_login_date: new Date(),
            refresh_token: refreshToken
        })

        const cookiesOption = {
            httpOnly: true,
            secure: true,
            sameSite: "None"
        }
        response.cookie('accessToken', accesstoken, cookiesOption)
        response.cookie('refreshToken', refreshToken, cookiesOption)

        // 👇 GET UPDATED USER DATA WITH PREFERENCES
        const userData = await UserModel.findById(user._id).select('-password -refresh_token').lean()
        const userWithUrls = await attachImageSignedUrls(userData)

        return response.json({
            message: "Login successfully",
            error: false,
            success: true,
            data: {
                user: userWithUrls,  // 👈 INCLUDE FULL USER DATA
                accesstoken,
                refreshToken
            }
        })

    } catch (error) {
        console.error("Login error:", error);
        return response.status(500).json({
            message: error.message || error,
            error: true,
            success: false
        })
    }
}

export async function refreshToken(request,response){
    try {  // ✅ ADD THIS: Ensure database connection first
        await connectDB();
        const refreshToken = request.cookies.refreshToken || request?.headers?.authorization?.split(" ")[1]  /// [ Bearer token]

        if(!refreshToken){
            return response.status(401).json({
                message : "Invalid token",
                error  : true,
                success : false
            })
        }

        const verifyToken = await jwt.verify(refreshToken,process.env.SECRET_KEY_REFRESH_TOKEN)

        if(!verifyToken){
            return response.status(401).json({
                message : "token is expired",
                error : true,
                success : false
            })
        }

        const userId = verifyToken?._id

        const newAccessToken = await generatedAccessToken(userId)

        const cookiesOption = {
            httpOnly : true,
            secure : true,
            sameSite : "None"
        }

        response.cookie('accessToken',newAccessToken,cookiesOption)

        return response.json({
            message : "New Access token generated",
            error : false,
            success : true,
            data : {
                accessToken : newAccessToken
            }
        })


    } catch (error) {
        return response.status(500).json({
            message : error.message || error,
            error : true,
            success : false
        })
    }
}



//logout controller
export async function logoutController(request,response){
    try {  // ✅ ADD THIS: Ensure database connection first
        await connectDB();
        const userid = request.userId //middleware

        const cookiesOption = {
            httpOnly : true,
            secure : true,
            sameSite : "None"
        }

        response.clearCookie("accessToken",cookiesOption)
        response.clearCookie("refreshToken",cookiesOption)

        const removeRefreshToken = await UserModel.findByIdAndUpdate(userid,{
            refresh_token : ""
        })

        return response.json({
            message : "Logout successfully",
            error : false,
            success : true
        })
    } catch (error) {
        return response.status(500).json({
            message : error.message || error,
            error : true,
            success : false
        })
    }
}


export async function sendOtpController(req, res) {
  try {  // ✅ ADD THIS: Ensure database connection first
        await connectDB();
    const { email, mobile } = req.body;
    if (!email && !mobile) return res.status(400).json({ message: "Provide email or mobile" });

    const { otp, encryptedOtp, iv, tag, encryptedDataKey, expiresAt } = await generateOtp();

    // Save OTP record in DB
    await UserModel.findOneAndUpdate(
      { email },
      {
        otp: {
          encryptedOtp,
          iv,
          tag,
          encryptedDataKey,
          expiresAt,
        },
      },
      { new: true }
    );

    // Send OTP
    await sendSmsOrEmail({ to: email || mobile, message: `Your OTP is ${otp}` });

    return res.json({ message: "OTP sent successfully", error: false, success: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: err.message, error: true, success: false });
  }
}

export async function verifyOtpController(req, res) {
  try {  // ✅ ADD THIS: Ensure database connection first
        await connectDB();
    const { email, otpSubmitted } = req.body;
    if (!email || !otpSubmitted) return res.status(400).json({ message: "Provide email & OTP" });

    const user = await UserModel.findOne({ email });
    if (!user?.otp) return res.status(400).json({ message: "OTP not found", error: true, success: false });

    const { encryptedOtp, iv, tag, encryptedDataKey, expiresAt } = user.otp;

    if (Date.now() > expiresAt) return res.status(400).json({ message: "OTP expired", error: true, success: false });

    const isValid = await verifyOtp(encryptedDataKey, iv, tag, encryptedOtp, otpSubmitted);

    if (!isValid) return res.status(400).json({ message: "Invalid OTP", error: true, success: false });

    // Clear OTP after successful verification
    await UserModel.findOneAndUpdate({ email }, { $unset: { otp: 1 } });

    return res.json({ message: "OTP verified successfully", error: false, success: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: err.message, error: true, success: false });
  }
}









