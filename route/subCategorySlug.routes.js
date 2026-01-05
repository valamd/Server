// // routes/subCategorySlug.routes.js
// import { Router } from 'express';
// import { 
//     getSubCategoryBySlug, 
//     getAllSubCategoriesWithSlugs,
//     generateSlugsForExistingSubCategories
// } from '../controllers/subCategorySlug.controller.js';

// const subCategorySlugRouter = Router();

// // 👇 PUBLIC ROUTES
// subCategorySlugRouter.get('/:slug', getSubCategoryBySlug);
// subCategorySlugRouter.get('/', getAllSubCategoriesWithSlugs);

// // 👇 ADMIN ROUTE (for one-time migration)
// subCategorySlugRouter.post('/generate-slugs', generateSlugsForExistingSubCategories);

// export default subCategorySlugRouter;



// routes/subCategorySlug.routes.js



import { Router } from 'express';
import { 
    getSubCategoryBySlug, 
    getAllSubCategoriesWithSlugs,
    generateSlugsForExistingSubCategories,
    getSubCategoryById // ✅ ADD THIS
} from '../controllers/subCategorySlug.controller.js';

const subCategorySlugRouter = Router();

// 👇 PUBLIC ROUTES
subCategorySlugRouter.get('/slug/:slug', getSubCategoryBySlug); // ✅ CHANGED: More specific path
subCategorySlugRouter.get('/id/:id', getSubCategoryById); // ✅ ADD: For backward compatibility
subCategorySlugRouter.get('/', getAllSubCategoriesWithSlugs);

// 👇 ADMIN ROUTE (for one-time migration)
subCategorySlugRouter.post('/generate-slugs', generateSlugsForExistingSubCategories);

export default subCategorySlugRouter;