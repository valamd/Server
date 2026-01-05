import CartProductModel from "../models/cartproduct.model.js";
import UserModel from "../models/user.model.js";
import { attachSignedUrl } from "../utils/signedUrlHelper.js";
import { attachImageSignedUrls } from "../utils/imageSignedUrlHelper.js";
import connectDB from "../config/connectDB.js";

export const addToCartItemController = async (request, response) => {
    try { // ✅ ADD THIS: Ensure database connection first
        await connectDB();
        const userId = request.userId;
        const { productId } = request.body;

        if (!productId) {
            return response.status(400).json({
                message: "Provide productId",
                error: true,
                success: false
            });
        }

        // Check if item already in cart
        const checkItemCart = await CartProductModel.findOne({
            userId: userId,
            productId: productId
        });

        if (checkItemCart) {
            return response.status(400).json({
                message: "Item already in cart",
                error: true,
                success: false
            });
        }

        // Create cart item with quantity fixed to 1
        const cartItem = new CartProductModel({
            quantity: 1, // Always set to 1 for 3D models
            userId: userId,
            productId: productId
        });

        const save = await cartItem.save();

        // Update user's shopping cart
        const updateCartUser = await UserModel.updateOne(
            { _id: userId },
            {
                $push: {
                    shopping_cart: productId
                }
            }
        );

        return response.json({
            data: save,
            message: "Item added successfully",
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

export const getCartItemController = async (request, response) => {
    try { // ✅ ADD THIS: Ensure database connection first
        await connectDB();
        const userId = request.userId;

        const cartItems = await CartProductModel.find({
            userId: userId
        }).populate('productId').lean();

        // ✅ FIXED: Attach signed URLs for product images and models
        const cartItemsWithSignedUrls = await Promise.all(
            cartItems.map(async (cartItem) => {
                if (cartItem.productId) {
                    // Step 1: Attach signed URLs for models and files
                    const productWithModelUrls = await attachSignedUrl(cartItem.productId);
                    
                    // Step 2: Attach signed URLs for images
                    const productWithAllUrls = await attachImageSignedUrls(productWithModelUrls);
                    
                    return {
                        ...cartItem,
                        productId: productWithAllUrls
                    };
                }
                return cartItem;
            })
        );

        // ✅ Debug: Check if signed URLs are properly attached
        console.log('🔍 Cart Items - Image signed URLs:', {
            totalItems: cartItemsWithSignedUrls.length,
            items: cartItemsWithSignedUrls.map(item => ({
                productId: item.productId?._id,
                productName: item.productId?.name,
                imagesCount: item.productId?.image?.length,
                firstImage: item.productId?.image?.[0] ? {
                    hasSignedUrl: !!item.productId.image[0].signedUrl,
                    signedUrl: item.productId.image[0].signedUrl?.substring(0, 50) + '...'
                } : 'No images'
            }))
        });

        return response.json({
            data: cartItemsWithSignedUrls,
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

export const updateCartItemQtyController = async (request, response) => {
    try { // ✅ ADD THIS: Ensure database connection first
        await connectDB();
        const { cartItemId } = request.body;
        
        if (!cartItemId) {
            return response.status(400).json({
                message: "Provide cartItemId",
                error: true,
                success: false
            });
        }

        // Force quantity to always be 1 for 3D models
        const updateCart = await CartProductModel.findByIdAndUpdate(
            cartItemId,
            {
                quantity: 1 // Always set to 1, ignore any quantity sent by client
            },
            { new: true }
        ).populate("productId").lean();

        if (!updateCart) {
            return response.status(404).json({
                message: "Cart item not found",
                error: true,
                success: false
            });
        }

        // ✅ FIXED: Attach signed URLs for the updated cart item
        let updatedCartWithUrls = updateCart;
        if (updateCart.productId) {
            const productWithModelUrls = await attachSignedUrl(updateCart.productId);
            const productWithAllUrls = await attachImageSignedUrls(productWithModelUrls);
            updatedCartWithUrls = {
                ...updateCart,
                productId: productWithAllUrls
            };
        }

        response.json({
            success: true,
            message: "Quantity updated",
            data: updatedCartWithUrls,
            notice: "For digital products, quantity is always 1 per purchase"
        });

    } catch (error) {
        response.status(500).json({
            success: false,
            message: error.message
        });
    }
};

export const deleteCartItemQtyController = async (request, response) => {
    try { // ✅ ADD THIS: Ensure database connection first
        await connectDB();
        const userId = request.userId;
        const { _id } = request.body;

        if (!_id) {
            return response.status(400).json({
                message: "Provide _id",
                error: true,
                success: false
            });
        }

        const deleteCartItem = await CartProductModel.deleteOne({
            _id,
            userId
        });

        return response.json({
            message: "Item removed from cart",
            error: false,
            success: true,
            data: deleteCartItem
        });

    } catch (error) {
        return response.status(500).json({
            message: error.message || error,
            error: true,
            success: false
        });
    }
};