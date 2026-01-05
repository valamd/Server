// routes/page.route.js
import express from 'express';
import {
  createPage,
  getPages,
  getPageBySlug,
  updatePage,
  deletePage
} from '../controllers/page.controller.js';

const PageRouter = express.Router();

PageRouter.post('/', createPage);
PageRouter.get('/', getPages);
PageRouter.get('/:slug', getPageBySlug);
PageRouter.put('/:id', updatePage);
PageRouter.delete('/:id', deletePage);

export default PageRouter;
