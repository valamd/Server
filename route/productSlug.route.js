import { Router } from 'express';
import { 
  getProductBySlug, 
  getAllProductsWithSlugs,
  generateSlugsForExistingProducts 
} from '../controllers/productSlug.controller.js';

const productSlugRouter = Router();

// 👇 PUBLIC ROUTES
productSlugRouter.get('/:slug', getProductBySlug);
productSlugRouter.get('/', getAllProductsWithSlugs);

// 👇 ADMIN ROUTE (for one-time migration)
productSlugRouter.post('/generate-slugs', generateSlugsForExistingProducts);

export default productSlugRouter;