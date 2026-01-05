



// import mongoose from "mongoose";

// const userSchema = new mongoose.Schema({
//     name: {
//         type: String,
//         required: [true, "Provide name"]
//     },
//     email: {
//         type: String,
//         required: [true, "provide email"],
//         unique: true
//     },
//     password: {
//         type: String,
//         required: [true, "provide password"]
//     },
//     // 👇 UPDATED: Changed from String to Array of image objects
//      image: [{
//         key: { type: String, required: true },
//         url: { type: String, required: true },
//         originalName: { type: String, required: true },
//         size: { type: Number, required: true },
//         mimeType: { type: String, required: true },
//         uploadedAt: { type: Date, default: Date.now }
//     }],
//     mobile: {
//         type: Number,
//         default: null
//     },
//     refresh_token: {
//         type: String,
//         default: ""
//     },
//     verify_email: {
//         type: Boolean,
//         default: false
//     },
//     last_login_date: {
//         type: Date,
//         default: ""
//     },
//     status: {
//         type: String,
//         enum: ["Active", "Inactive", "Suspended"],
//         default: "Active"
//     },
//     address_details: [
//         {
//             type: mongoose.Schema.ObjectId,
//             ref: 'address'
//         }
//     ],
//     shopping_cart: [
//         {
//             type: mongoose.Schema.ObjectId,
//             ref: 'cartProduct'
//         }
//     ],
//     orderHistory: [
//         {
//             type: mongoose.Schema.ObjectId,
//             ref: 'order'
//         }
//     ],
//     role: {
//         type: String,
//         enum: ['ADMIN', "USER"],
//         default: "USER"
//     },
//     otp: {
//         encryptedOtp: String,
//         iv: String,
//         tag: String,
//         encryptedDataKey: String,
//         expiresAt: Date
//     }
// }, {
//     timestamps: true
// });

// const UserModel = mongoose.model("User", userSchema);
// export default UserModel;










import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, "Provide name"]
    },
    email: {
        type: String,
        required: [true, "provide email"],
        unique: true
    },
    password: {
        type: String,
        required: [true, "provide password"]
    },
    // 👇 UPDATED: Changed from String to Array of image objects
    image: [{
        key: { type: String, required: true },
        url: { type: String, required: true },
        originalName: { type: String, required: true },
        size: { type: Number, required: true },
        mimeType: { type: String, required: true },
        uploadedAt: { type: Date, default: Date.now }
    }],
    mobile: {
        type: Number,
        default: null
    },
    refresh_token: {
        type: String,
        default: ""
    },
    verify_email: {
        type: Boolean,
        default: false
    },
    last_login_date: {
        type: Date,
        default: ""
    },
    status: {
        type: String,
        enum: ["Active", "Inactive", "Suspended"],
        default: "Active"
    },
    // 👇 ADDED: Theme preferences
    preferences: {
        theme: {
            type: String,
            enum: ['light', 'dark', 'auto'],
            default: 'auto'
        },
        language: {
            type: String,
            default: 'en'
        },
        notifications: {
            email: { type: Boolean, default: true },
            sms: { type: Boolean, default: false }
        }
    },
    address_details: [
        {
            type: mongoose.Schema.ObjectId,
            ref: 'address'
        }
    ],
    shopping_cart: [
        {
            type: mongoose.Schema.ObjectId,
            ref: 'cartProduct'
        }
    ],
    orderHistory: [
        {
            type: mongoose.Schema.ObjectId,
            ref: 'order'
        }
    ],
    role: {
        type: String,
        enum: ['ADMIN', "USER"],
        default: "USER"
    },
    otp: {
        encryptedOtp: String,
        iv: String,
        tag: String,
        encryptedDataKey: String,
        expiresAt: Date
    }
}, {
    timestamps: true
});

const UserModel = mongoose.model("User", userSchema);
export default UserModel;