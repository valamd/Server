import Stripe from "../config/stripe.js";
import CartProductModel from "../models/cartproduct.model.js";
import OrderModel from "../models/order.model.js";
import UserModel from "../models/user.model.js";
import mongoose from "mongoose";
import { attachSignedUrl } from "../utils/signedUrlHelper.js";
import { attachImageSignedUrls } from "../utils/imageSignedUrlHelper.js"; // ✅ ADD THIS
import connectDB from "../config/connectDB.js";

export async function getOrderDetailsController(req, res) {
  try {  // ✅ ADD THIS: Ensure database connection first
        await connectDB();
    const userId = req.userId;

    const orders = await OrderModel.find({ userId })
      .sort({ createdAt: -1 })
      .populate("delivery_address")
      .populate({
        path: "productId",
        select: "name image files model price discount description",
      });

    const signedOrders = await Promise.all(
      orders.map(async (order) => {
        let signedProduct = null;

        // ✅ FIXED: Attach signed URLs for both productId and product_details
        if (order.productId) {
          // Step 1: Attach signed URLs for models and files
          const productWithModelUrls = await attachSignedUrl(order.productId);
          // Step 2: Attach signed URLs for images
          signedProduct = await attachImageSignedUrls(productWithModelUrls);
        } else if (order.product_details) {
          // Handle product_details object
          const productWithModelUrls = await attachSignedUrl(order.product_details);
          signedProduct = await attachImageSignedUrls(productWithModelUrls);
        }

        return {
          ...order.toObject(),
          product_details: signedProduct,
        };
      })
    );

    // ✅ Debug: Check if signed URLs are properly attached
    console.log('🔍 Order Details - Signed URLs:', {
      totalOrders: signedOrders.length,
      orders: signedOrders.map(order => ({
        orderId: order._id,
        productName: order.product_details?.name,
        imagesCount: order.product_details?.image?.length,
        firstImage: order.product_details?.image?.[0] ? {
          hasSignedUrl: !!order.product_details.image[0].signedUrl,
          signedUrl: order.product_details.image[0].signedUrl?.substring(0, 50) + '...'
        } : 'No images'
      }))
    });

    return res.json({
      success: true,
      data: signedOrders,
      message: "Order list with signed URLs",
    });
  } catch (error) {
    console.error("Error fetching orders:", error);
    res.status(500).json({ success: false, message: error.message });
  }
}

const getOrderProductItems = async ({
  lineItems,
  userId,
  addressId,
  paymentId,
  payment_status,
}) => {
  const productList = [];

  if (lineItems?.data?.length) {
    for (const item of lineItems.data) {
      const product = await Stripe.products.retrieve(item.price.product);

      // ✅ FIXED: Store image as object with key/url structure for consistency
      const payload = {
        userId: userId,
        orderId: `ORD-${new mongoose.Types.ObjectId()}`,
        productId: product.metadata.productId,
        product_details: {
          name: product.name,
          image: product.images.map(img => ({
            // Convert Stripe image URLs to proper image objects
            url: img,
            // You might want to extract key from URL or handle differently
            // For now, we'll use URL as both url and key
            key: img.split('/').pop() || `stripe-img-${Date.now()}`
          }))
        },
        paymentId: paymentId,
        payment_status: payment_status,
        delivery_address: addressId,
        subTotalAmt: Number(item.amount_total / 100),
        totalAmt: Number(item.amount_total / 100),
      };

      productList.push(payload);
    }
  }

  return productList;
}

// http://localhost:8070/api/order/webhook
export async function webhookStripe(request, response) {

  const event = request.body;
  const endPointSecret = process.env.STRIPE_ENPOINT_WEBHOOK_SECRET_KEY;

  console.log("event", event);

  // Handle the event
  switch (event.type) {
    case 'checkout.session.completed':
      const session = event.data.object;
      const lineItems = await Stripe.checkout.sessions.listLineItems(session.id);
      const userId = session.metadata.userId;
      const orderProduct = await getOrderProductItems({
        lineItems: lineItems,
        userId: userId,
        addressId: session.metadata.addressId,
        paymentId: session.payment_intent,
        payment_status: session.payment_status,
      });

      const order = await OrderModel.insertMany(orderProduct);

      console.log(order);
      if (Boolean(order[0])) {
        const removeCartItems = await UserModel.findByIdAndUpdate(userId, {
          shopping_cart: []
        });
        const removeCartProductDB = await CartProductModel.deleteMany({ userId: userId });
      }
      break;
    default:
      console.log(`Unhandled event type ${event.type}`);
  }

  // Return a response to acknowledge receipt of the event
  response.json({ received: true });
}

export async function CashOnDeliveryOrderController(request, response) {
  try {  // ✅ ADD THIS: Ensure database connection first
        await connectDB();
    const userId = request.userId;
    const { list_items, totalAmt, addressId, subTotalAmt } = request.body;

    const payload = list_items.map(el => ({
      userId,
      orderId: `ORD-${new mongoose.Types.ObjectId()}`,
      productId: el.productId._id,
      product_details: {
        name: el.productId.name,
        image: el.productId.image, // This should already be in the new format from cart
        files: el.productId.files || [],
        model: el.productId.model || null,
      },
      paymentId: "",
      payment_status: "CASH ON DELIVERY",
      delivery_address: addressId,
      subTotalAmt,
      totalAmt,
    }));

    const generatedOrder = await OrderModel.insertMany(payload);

    await CartProductModel.deleteMany({ userId });
    await UserModel.updateOne({ _id: userId }, { shopping_cart: [] });

    return response.json({
      message: "Order successfully created",
      error: false,
      success: true,
      data: generatedOrder,
    });
  } catch (error) {
    return response.status(500).json({
      message: error.message || error,
      error: true,
      success: false,
    });
  }
}

export const pricewithDiscount = (price, dis = 1) => {
  const discountAmout = Math.ceil((Number(price) * Number(dis)) / 100);
  const actualPrice = Number(price) - Number(discountAmout);
  return actualPrice;
}

export async function paymentController(request, response) {
  try {  // ✅ ADD THIS: Ensure database connection first
        await connectDB();
    const userId = request.userId; // auth middleware 
    const { list_items, totalAmt, addressId, subTotalAmt } = request.body;

    const user = await UserModel.findById(userId);

    const line_items = list_items.map(item => {
      // ✅ Get image URL for Stripe (use signedUrl if available, otherwise url)
      const productImage = item.productId.image?.[0];
      const imageUrl = productImage?.signedUrl || productImage?.url || productImage;

      return {
        price_data: {
          currency: 'inr',
          product_data: {
            name: item.productId.name,
            images: [imageUrl], // Use the proper image URL
            metadata: {
              productId: item.productId._id
            }
          },
          unit_amount: pricewithDiscount(item.productId.price, item.productId.discount) * 100
        },
        adjustable_quantity: {
          enabled: true,
          minimum: 1
        },
        quantity: item.quantity
      };
    });

    const params = {
      submit_type: 'pay',
      mode: 'payment',
      payment_method_types: ['card'],
      customer_email: user.email,
      metadata: {
        userId: userId,
        addressId: addressId
      },
      line_items: line_items,
      success_url: `${process.env.FRONTEND_URL}/success`,
      cancel_url: `${process.env.FRONTEND_URL}/cancel`
    };

    const session = await Stripe.checkout.sessions.create(params);

    return response.status(200).json(session);

  } catch (error) {
    return response.status(500).json({
      message: error.message || error,
      error: true,
      success: false
    });
  }
}