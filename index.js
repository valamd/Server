




// // import express from 'express';
// // import cors from 'cors';
// // import dotenv from 'dotenv';
// // dotenv.config();
// // import cookieParser from 'cookie-parser';
// // import morgan from 'morgan';
// // import helmet from 'helmet';
// // import passport from 'passport'; // ✅ ADD THIS
// // import connectDB from './config/connectDB.js';
// // import path from 'path';
// // import { fileURLToPath } from 'url'; // ✅ ADD FOR ES MODULES

// // // ✅ ES Modules __dirname equivalent
// // const __filename = fileURLToPath(import.meta.url);
// // const __dirname = path.dirname(__filename);

// // // ✅ Routes
// // import userRouter from './route/user.route.js';
// // import categoryRouter from './route/category.route.js';
// // import uploadimg from './route/uploadimg.route.js';
// // import subCategoryRouter from './route/subCategory.route.js';
// // import productRouter from './route/product.route.js';
// // import cartRouter from './route/cart.route.js';
// // import addressRouter from './route/address.route.js';
// // import orderRouter from './route/order.route.js';
// // import pageRouter from './route/page.route.js';

// // // ✅ Other route imports
// // import productSlugRouter from './route/productSlug.route.js'; 
// // import categorySlugRouter from './route/categorySlug.route.js';
// // import subCategorySlugRouter from './route/subCategorySlug.routes.js';
// // import { configurePassport } from './config/oauth.js'; 



// // const app = express();

// // // ✅ Configure Passport (must come before middleware)
// // configurePassport(); 

// // // ✅ Enhanced CORS configuration for production
// // const allowedOrigins = [
// //   'https://free3dmp-com-fymo.vercel.app',
// //   'https://free3dmp.com', // ✅ Add your production domain
// //   'http://localhost:5173',
// // ];

// // app.use(
// //   cors({
// //     credentials: true,
// //     origin: (origin, callback) => {
// //       // Allow requests with no origin (like mobile apps, Postman)
// //       if (!origin) return callback(null, true);
      
// //       if (allowedOrigins.includes(origin)) {
// //         callback(null, true);
// //       } else {
// //         console.log('❌ Blocked by CORS:', origin);
// //         callback(new Error('Not allowed by CORS'));
// //       }
// //     },
// //     methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
// //     allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
// //   })
// // );

// // // ✅ Enhanced security middleware
// // app.use(helmet({
// //   crossOriginResourcePolicy: { policy: "cross-origin" },
// //   contentSecurityPolicy: {
// //     directives: {
// //       defaultSrc: ["'self'"],
// //       scriptSrc: ["'self'", "'unsafe-inline'"],
// //       styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
// //       fontSrc: ["'self'", "https://fonts.gstatic.com"],
// //       imgSrc: ["'self'", "data:", "https:", "blob:"],
// //       connectSrc: ["'self'", "https:"]
// //     }
// //   }
// // }));

// // // ✅ Body parsing middleware with limits
// // app.use(express.json({ limit: '10mb' }));
// // app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// // app.use(cookieParser());

// // // ✅ Enhanced logging
// // app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// // // ✅ Initialize Passport (must come after cookieParser)
// // app.use(passport.initialize());

// // // ✅ Serve static files - enhanced for production
// // app.use(express.static(path.join(__dirname, 'dist'), {
// //   maxAge: process.env.NODE_ENV === 'production' ? '1y' : '0',
// //   etag: true,
// //   lastModified: true
// // }));

// // // ✅ Health check route
// // app.get('/health', (req, res) => {
// //   res.status(200).json({ 
// //     status: 'OK', 
// //     timestamp: new Date().toISOString(),
// //     environment: process.env.NODE_ENV || 'development'
// //   });
// // });

// // // ✅ Root route
// // app.get('/', (req, res) => {
// //   res.json({ 
// //     message: '✅ 3D Model Marketplace API is running successfully',
// //     version: '1.0.0',
// //     environment: process.env.NODE_ENV || 'development'
// //   });
// // });

// // // ✅ Enhanced error handling middleware
// // app.use((error, req, res, next) => {
// //   console.error('Error:', error);

// //   if (error.name === 'CastError' && error.kind === 'ObjectId') {
// //     return res.status(404).json({ 
// //       success: false,
// //       message: 'Resource not found' 
// //     });
// //   }

// //   if (error.name === 'ValidationError') {
// //     return res.status(400).json({ 
// //       success: false,
// //       message: 'Validation error',
// //       errors: error.errors 
// //     });
// //   }

// //   if (error.name === 'JsonWebTokenError') {
// //     return res.status(401).json({ 
// //       success: false,
// //       message: 'Invalid token' 
// //     });
// //   }

// //   // Default error
// //   const statusCode = error.statusCode || 500;
// //   const message = process.env.NODE_ENV === 'production' 
// //     ? 'Internal server error' 
// //     : error.message;

// //   res.status(statusCode).json({ 
// //     success: false,
// //     message 
// //   });
// // });



// // app.use('/api/user', userRouter);
// // app.use('/api/category', categoryRouter);
// // app.use('/api/file', uploadimg);
// // app.use('/api/page', pageRouter);
// // app.use('/api/subcategory', subCategoryRouter);
// // app.use('/api/product', productRouter);
// // app.use('/api/cart', cartRouter);
// // app.use('/api/address', addressRouter);
// // app.use('/api/order', orderRouter);
// // app.use('/api/product-slug', productSlugRouter);
// // app.use('/api/category-slug', categorySlugRouter);
// // app.use('/api/subcategory-slug', subCategorySlugRouter);

// // // ✅ Enhanced 404 handling for API routes
// // app.use('/api/*', (req, res) => {
// //   res.status(404).json({ 
// //     success: false,
// //     message: 'API endpoint not found',
// //     path: req.originalUrl
// //   });
// // });

// // // ✅ Catch-all handler for SPA (MUST BE LAST)
// // app.get('*', (req, res) => {
// //   // Don't serve HTML for API routes
// //   if (req.path.startsWith('/api/')) {
// //     return res.status(404).json({ 
// //       success: false,
// //       message: 'API endpoint not found' 
// //     });
// //   }
  
// //   // Serve React app for all other routes
// //   res.sendFile(path.join(__dirname, 'dist', 'index.html'));
// // });

// // // ✅ Graceful shutdown handling
// // process.on('SIGINT', () => {
// //   console.log('Received SIGINT. Shutting down gracefully...');
// //   process.exit(0);
// // });

// // process.on('SIGTERM', () => {
// //   console.log('Received SIGTERM. Shutting down gracefully...');
// //   process.exit(0);
// // });

// // // ✅ Enhanced server startup
// // const PORT = process.env.PORT || 8080;

// // connectDB().then(() => {
// //   app.listen(PORT, () => {
// //     console.log(`🚀 SERVER IS RUNNING on port ${PORT}`);
// //     console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
// //     console.log(`📊 Health check: http://localhost:${PORT}/health`);
    
// //     if (process.env.NODE_ENV === 'production') {
// //       console.log('🔒 Production mode enabled');
// //     }
// //   });
// // }).catch((error) => {
// //   console.error('❌ Failed to start server:', error);
// //   process.exit(1);
// // });

// // export default app;





// import express from 'express';
// import cors from 'cors';
// import dotenv from 'dotenv';
// dotenv.config();
// import cookieParser from 'cookie-parser';
// import morgan from 'morgan';
// import helmet from 'helmet';
// import passport from 'passport';
// import connectDB from './config/connectDB.js';
// import path from 'path';
// import { fileURLToPath } from 'url';
// import mongoose from 'mongoose';

// // ✅ ES Modules __dirname equivalent
// const __filename = fileURLToPath(import.meta.url);
// const __dirname = path.dirname(__filename);

// // ✅ Routes
// import userRouter from './route/user.route.js';
// import categoryRouter from './route/category.route.js';
// import uploadimg from './route/uploadimg.route.js';
// import subCategoryRouter from './route/subCategory.route.js';
// import productRouter from './route/product.route.js';
// import cartRouter from './route/cart.route.js';
// import addressRouter from './route/address.route.js';
// import orderRouter from './route/order.route.js';
// import pageRouter from './route/page.route.js';
// import productSlugRouter from './route/productSlug.route.js'; 
// import categorySlugRouter from './route/categorySlug.route.js';
// import subCategorySlugRouter from './route/subCategorySlug.routes.js';
// import { configurePassport } from './config/oauth.js'; 

// const app = express();

// // ✅ Configure Passport
// configurePassport();

// // ✅ Enhanced CORS configuration - UPDATE WITH YOUR CLIENT URL
// const allowedOrigins = [
//   'http://localhost:5173',
//   process.env.FRONTEND_URL // Add this
// ];

// app.use(
//   cors({
//     credentials: true,
//     origin: (origin, callback) => {
//       if (!origin || allowedOrigins.includes(origin)) {
//         callback(null, true);
//       } else {
//         console.log('❌ Blocked by CORS:', origin);
//         callback(new Error('Not allowed by CORS'));
//       }
//     },
//     methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
//     allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
//   })
// );

// // ✅ Security middleware
// app.use(helmet({
//   crossOriginResourcePolicy: { policy: "cross-origin" }
// }));

// app.use(express.json({ limit: '10mb' }));
// app.use(express.urlencoded({ extended: true, limit: '10mb' }));
// app.use(cookieParser());
// app.use(morgan('combined')); // Use 'combined' for production
// app.use(passport.initialize());

// // ✅ REMOVE STATIC FILE SERVING - Server should only handle API
// // ❌ Remove these lines completely:
// // app.use(express.static(path.join(__dirname, 'dist')));
// // app.get('*', (req, res) => { ... });

// // ✅ Health check route (important for monitoring)

// // Add this test route
// // Test endpoint
// app.get('/api/test-db', async (req, res) => {
//   try {
//     await connectDB();
//     const state = mongoose.connection.readyState;
//     const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
    
//     res.json({
//       success: true,
//       database: states[state],
//       connected: state === 1,
//       timestamp: new Date().toISOString()
//     });
//   } catch (error) {
//     res.status(500).json({ 
//       success: false, 
//       message: error.message,
//       connected: false 
//     });
//   }
// });


// app.get('/api/check-db-state', (req, res) => {
//   const mongoose = require('mongoose');
//   const states = {
//     0: 'disconnected',
//     1: 'connected', 
//     2: 'connecting',
//     3: 'disconnecting',
//     99: 'uninitialized'
//   };
  
//   res.json({
//     connectionState: states[mongoose.connection.readyState] || 'unknown',
//     readyState: mongoose.connection.readyState,
//     host: mongoose.connection.host,
//     port: mongoose.connection.port,
//     name: mongoose.connection.name,
//     models: Object.keys(mongoose.connection.models),
//     collections: Object.keys(mongoose.connection.collections)
//   });
// });


// app.get('/health', (req, res) => {
//   res.status(200).json({ 
//     status: 'OK', 
//     timestamp: new Date().toISOString(),
//     environment: process.env.NODE_ENV || 'production',
//     platform: 'Vercel Serverless'
//   });
// });

// app.get('/api/health-detailed', async (req, res) => {
//   const health = {
//     timestamp: new Date().toISOString(),
//     status: 'checking',
//     checks: {}
//   };
  
//   try {
//     // Check MongoDB connection
//     await connectDB();
//     const dbState = mongoose.connection.readyState;
//     health.checks.database = { 
//       status: dbState === 1 ? 'connected' : 'disconnected',
//       readyState: dbState 
//     };
    
//     // Test a simple query
//     const db = mongoose.connection.db;
//     await db.command({ ping: 1 });
//     health.checks.query = { status: 'working' };
    
//     health.status = 'healthy';
//     res.json(health);
    
//   } catch (error) {
//     health.status = 'unhealthy';
//     health.checks.database = { status: 'error', error: error.message };
//     res.status(503).json(health);
//   }
// });

// // ✅ Root route
// app.get('/', (req, res) => {
//   res.json({ 
//     message: '3D  Marketplace API Server is running',
//     version: '1.0.0',
//     environment: process.env.NODE_ENV || 'production',
//     docs: '/api/health for status'
//   });
// });

// // ✅ API Routes
// app.use('/api/user', userRouter);
// app.use('/api/category', categoryRouter);
// app.use('/api/file', uploadimg);
// app.use('/api/page', pageRouter);
// app.use('/api/subcategory', subCategoryRouter);
// app.use('/api/product', productRouter);
// app.use('/api/cart', cartRouter);
// app.use('/api/address', addressRouter);
// app.use('/api/order', orderRouter);
// app.use('/api/product-slug', productSlugRouter);
// app.use('/api/category-slug', categorySlugRouter);
// app.use('/api/subcategory-slug', subCategorySlugRouter);

// // ✅ API 404 handler
// app.use('/api/*', (req, res) => {
//   res.status(404).json({ 
//     success: false,
//     message: 'API endpoint not found',
//     path: req.originalUrl
//   });
// });

// // ✅ Remove the SPA catch-all handler completely
// // This was causing the crash - Vercel serverless doesn't need it

// // ✅ Enhanced error handling
// app.use((error, req, res, next) => {
//   console.error('Server Error:', error);

//   // MongoDB errors
//   if (error.name === 'CastError' && error.kind === 'ObjectId') {
//     return res.status(404).json({ 
//       success: false,
//       message: 'Resource not found' 
//     });
//   }

//   if (error.name === 'ValidationError') {
//     return res.status(400).json({ 
//       success: false,
//       message: 'Validation error',
//       errors: error.errors 
//     });
//   }

//   if (error.name === 'JsonWebTokenError') {
//     return res.status(401).json({ 
//       success: false,
//       message: 'Invalid token' 
//     });
//   }

//   // Default error
//   const statusCode = error.statusCode || 500;
//   res.status(statusCode).json({ 
//     success: false,
//     message: 'Internal server error',
//     ...(process.env.NODE_ENV !== 'production' && { debug: error.message })
//   });
// });

// // ✅ Vercel Serverless compatible connection
// // Don't start the server if we're in Vercel
// if (!process.env.VERCEL) {
//   const PORT = process.env.PORT || 8080;
//   connectDB().then(() => {
//     app.listen(PORT, () => {
//       console.log(`🚀 Server running on port ${PORT}`);
//     });
//   }).catch((error) => {
//     console.error('❌ Database connection failed:', error);
//     process.exit(1);
//   });
// }

// // Export for Vercel
// export default app;

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
dotenv.config();
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import helmet from 'helmet';
import passport from 'passport';
import connectDB from './config/connectDB.js';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';

// ✅ ES Modules __dirname equivalent
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ✅ Routes
import userRouter from './route/user.route.js';
import categoryRouter from './route/category.route.js';
import uploadimg from './route/uploadimg.route.js';
import subCategoryRouter from './route/subCategory.route.js';
import productRouter from './route/product.route.js';
import cartRouter from './route/cart.route.js';
import addressRouter from './route/address.route.js';
import orderRouter from './route/order.route.js';
import pageRouter from './route/page.route.js';
import productSlugRouter from './route/productSlug.route.js'; 
import categorySlugRouter from './route/categorySlug.route.js';
import subCategorySlugRouter from './route/subCategorySlug.routes.js';
import { configurePassport } from './config/oauth.js'; 

const app = express();

// ✅ Configure Passport
configurePassport();

// ✅ Enhanced CORS configuration
const allowedOrigins = [
  'http://localhost:5173',
  process.env.FRONTEND_URL
];

app.use(
  cors({
    credentials: true,
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        console.log('❌ Blocked by CORS:', origin);
        callback(new Error('Not allowed by CORS'));
      }
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
  })
);

// ✅ Security middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());
app.use(morgan('combined'));
app.use(passport.initialize());

// ✅ Health check and test routes
app.get('/api/test-db', async (req, res) => {
  try {
    await connectDB();
    const state = mongoose.connection.readyState;
    const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
    
    res.json({
      success: true,
      database: states[state],
      connected: state === 1,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: error.message,
      connected: false 
    });
  }
});

app.get('/api/check-db-state', (req, res) => {
  const states = {
    0: 'disconnected',
    1: 'connected', 
    2: 'connecting',
    3: 'disconnecting'
  };
  
  res.json({
    connectionState: states[mongoose.connection.readyState] || 'unknown',
    readyState: mongoose.connection.readyState,
    host: mongoose.connection.host,
    port: mongoose.connection.port,
    name: mongoose.connection.name,
    models: Object.keys(mongoose.connection.models || {}),
    collections: Object.keys(mongoose.connection.collections || {})
  });
});

app.get('/health', (req, res) => {
  res.status(200).json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'production',
    platform: 'Vercel Serverless'
  });
});

app.get('/api/health-detailed', async (req, res) => {
  const health = {
    timestamp: new Date().toISOString(),
    status: 'checking',
    checks: {}
  };
  
  try {
    // Check MongoDB connection
    await connectDB();
    const dbState = mongoose.connection.readyState;
    const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
    
    health.checks.database = { 
      status: dbState === 1 ? 'connected' : states[dbState],
      readyState: dbState,
      connectionState: states[dbState]
    };
    
    // Test a simple query if connected
    if (dbState === 1) {
      const db = mongoose.connection.db;
      await db.command({ ping: 1 });
      health.checks.query = { status: 'working' };
      health.status = 'healthy';
    } else {
      health.checks.query = { status: 'skipped - db not connected' };
      health.status = 'unhealthy';
    }
    
    res.json(health);
    
  } catch (error) {
    health.status = 'unhealthy';
    health.checks.database = { 
      status: 'error', 
      error: error.message,
      readyState: mongoose.connection.readyState
    };
    res.status(503).json(health);
  }
});

// ✅ Root route
app.get('/', (req, res) => {
  res.json({ 
    message: '3D Marketplace API Server is running',
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'production',
    docs: '/api/health for status'
  });
});

// ✅ API Routes
app.use('/api/user', userRouter);
app.use('/api/category', categoryRouter);
app.use('/api/file', uploadimg);
app.use('/api/page', pageRouter);
app.use('/api/subcategory', subCategoryRouter);
app.use('/api/product', productRouter);
app.use('/api/cart', cartRouter);
app.use('/api/address', addressRouter);
app.use('/api/order', orderRouter);
app.use('/api/product-slug', productSlugRouter);
app.use('/api/category-slug', categorySlugRouter);
app.use('/api/subcategory-slug', subCategorySlugRouter);

// ✅ API 404 handler
app.use('/api/*', (req, res) => {
  res.status(404).json({ 
    success: false,
    message: 'API endpoint not found',
    path: req.originalUrl
  });
});

// ✅ Enhanced error handling
app.use((error, req, res, next) => {
  console.error('Server Error:', error);

  // MongoDB errors
  if (error.name === 'CastError' && error.kind === 'ObjectId') {
    return res.status(404).json({ 
      success: false,
      message: 'Resource not found' 
    });
  }

  if (error.name === 'ValidationError') {
    return res.status(400).json({ 
      success: false,
      message: 'Validation error',
      errors: error.errors 
    });
  }

  if (error.name === 'JsonWebTokenError') {
    return res.status(401).json({ 
      success: false,
      message: 'Invalid token' 
    });
  }

  // Default error
  const statusCode = error.statusCode || 500;
  res.status(statusCode).json({ 
    success: false,
    message: 'Internal server error',
    ...(process.env.NODE_ENV !== 'production' && { debug: error.message })
  });
});

// ✅ Vercel Serverless compatible connection
if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 8080;
  connectDB().then(() => {
    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
    });
  }).catch((error) => {
    console.error('❌ Database connection failed:', error);
    process.exit(1);
  });
}

// ✅ Export for Vercel - ONLY export the app
export default app;