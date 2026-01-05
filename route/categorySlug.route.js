

import { Router } from 'express';
import { 
    getCategoryBySlug, 
    getAllCategoriesWithSlugs,
    generateSlugsForExistingCategories,
    getCategoryById // ✅ ADD THIS
} from '../controllers/categorySlug.controller.js';

const categorySlugRouter = Router();

// 👇 PUBLIC ROUTES
categorySlugRouter.get('/slug/:slug', getCategoryBySlug); // ✅ CHANGED: More specific path
categorySlugRouter.get('/id/:id', getCategoryById); // ✅ ADD: For backward compatibility
categorySlugRouter.get('/', getAllCategoriesWithSlugs);

// 👇 ADMIN ROUTE (for one-time migration)
categorySlugRouter.post('/generate-slugs', generateSlugsForExistingCategories);

export default categorySlugRouter;