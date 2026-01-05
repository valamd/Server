// // import mongoose from "mongoose";
// // import dotenv from 'dotenv'
// // dotenv.config()

// // if(!process.env.MONGODB_URI){
// //     throw new Error(
// //         "Please provide MONGODB_URI in the .env fil"
// //     )
// // }

// // async function connectDB(){
// //     try {
// //         await mongoose.connect(process.env.MONGODB_URI)
// //         console.log("connect DB")
// //     } catch (error) {
// //         console.log("Mongodb connect error",error)
// //         process.exit(1)
// //     }
// // }

// // export default connectDB



// import mongoose from "mongoose";
// import dotenv from 'dotenv'
// dotenv.config()

// if(!process.env.MONGODB_URI){
//     throw new Error("Please provide MONGODB_URI in the .env file")
// }

// const MONGODB_URI = process.env.MONGODB_URI;

// let cached = global.mongoose;

// if (!cached) {
//   cached = global.mongoose = { conn: null, promise: null };
// }

// async function connectDB() {
//   if (cached.conn) {
//     return cached.conn;
//   }

//   if (!cached.promise) {
//     const opts = {
//       bufferCommands: false,
//       maxPoolSize: 10,
//       serverSelectionTimeoutMS: 5000,
//       socketTimeoutMS: 45000,
//     };

//     cached.promise = mongoose.connect(MONGODB_URI, opts).then((mongoose) => {
//       console.log("MongoDB connected successfully");
//       return mongoose;
//     });
//   }

//   try {
//     cached.conn = await cached.promise;
//   } catch (error) {
//     cached.promise = null;
//     console.error("MongoDB connection error:", error);
//     throw error;
//   }

//   return cached.conn;
// }

// export default connectDB;



import mongoose from "mongoose";
import dotenv from 'dotenv'
dotenv.config()

if(!process.env.MONGODB_URI){
    throw new Error("Please provide MONGODB_URI in the .env file")
}

const MONGODB_URI = process.env.MONGODB_URI;

// Serverless connection caching
const globalWithMongoose = global;
let cached = globalWithMongoose.mongoose;

if (!cached) {
  cached = globalWithMongoose.mongoose = { conn: null, promise: null };
}

async function connectDB() {
  // If we have a cached connection and it's connected, use it
  if (cached.conn && mongoose.connection.readyState === 1) {
    console.log("✅ Using cached MongoDB connection");
    return cached.conn;
  }

  // If connection exists but is disconnected, clean it up
  if (cached.conn && mongoose.connection.readyState !== 1) {
    console.log("🔄 Cleaning up disconnected connection");
    cached.conn = null;
    cached.promise = null;
  }

  // Create new connection if none exists
  if (!cached.promise) {
    console.log("🔄 Creating new MongoDB connection");
    
    const opts = {
      bufferCommands: false, // Disable mongoose buffering
      maxPoolSize: 10,
      minPoolSize: 1,
      socketTimeoutMS: 45000,
      serverSelectionTimeoutMS: 10000, // Increased to 10 seconds
      family: 4, // Use IPv4
    };

    cached.promise = mongoose.connect(MONGODB_URI, opts)
      .then((mongoose) => {
        console.log("✅ MongoDB connected successfully");
        return mongoose;
      })
      .catch((error) => {
        console.error("❌ MongoDB connection failed:", error);
        cached.promise = null;
        throw error;
      });
  }

  try {
    cached.conn = await cached.promise;
  } catch (error) {
    cached.promise = null;
    console.error("❌ Failed to establish MongoDB connection:", error);
    throw error;
  }

  return cached.conn;
}

export default connectDB;