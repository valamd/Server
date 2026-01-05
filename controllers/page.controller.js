// controllers/page.controller.js
import { Page } from '../models/page.model.js';
import slugify from 'slugify';
import connectDB from "../config/connectDB.js";

// create a new page
export async function createPage(req, res) {
  try {  // ✅ ADD THIS: Ensure database connection first
        await connectDB();
    const { title, slug, content } = req.body;
    if (!title || !content) return res.status(400).json({ message: 'title and content required' });

    // if slug not provided, create from title
    const generatedSlug = slug && slug.trim() !== '' ? slugify(slug, { lower: true, strict: true }) : slugify(title, { lower: true, strict: true });

    // check unique
    const exists = await Page.findOne({ slug: generatedSlug });
    if (exists) return res.status(409).json({ message: 'slug already exists' });

    const page = await Page.create({ title, slug: generatedSlug, content });
    return res.status(201).json(page);
  } catch (err) {
    console.error('createPage error', err);
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
}

// list all pages (admin)
export async function getPages(req, res) {
  try {  // ✅ ADD THIS: Ensure database connection first
        await connectDB();
    const pages = await Page.find().sort({ updatedAt: -1 });
    return res.json(pages);
  } catch (err) {
    console.error('getPages error', err);
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
}

// get page by slug (public)
export async function getPageBySlug(req, res) {
  try {  // ✅ ADD THIS: Ensure database connection first
        await connectDB();
    const { slug } = req.params;
    const page = await Page.findOne({ slug });
    if (!page) return res.status(404).json({ message: 'Page not found' });
    return res.json(page);
  } catch (err) {
    console.error('getPageBySlug error', err);
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
}

// update page by id (admin)
export async function updatePage(req, res) {
  try {  // ✅ ADD THIS: Ensure database connection first
        await connectDB();
    const { id } = req.params;
    const { title, slug, content } = req.body;
    if (!title || !content) return res.status(400).json({ message: 'title and content required' });

    const newSlug = slug && slug.trim() !== '' ? slugify(slug, { lower: true, strict: true }) : slugify(title, { lower: true, strict: true });

    // ensure not colliding with other pages
    const conflict = await Page.findOne({ slug: newSlug, _id: { $ne: id } });
    if (conflict) return res.status(409).json({ message: 'slug already used by another page' });

    const updated = await Page.findByIdAndUpdate(id, { title, slug: newSlug, content }, { new: true });
    if (!updated) return res.status(404).json({ message: 'Page not found' });

    return res.json(updated);
  } catch (err) {
    console.error('updatePage error', err);
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
}

// delete page by id (admin)
export async function deletePage(req, res) {
  try {  // ✅ ADD THIS: Ensure database connection first
        await connectDB();
    const { id } = req.params;
    const removed = await Page.findByIdAndDelete(id);
    if (!removed) return res.status(404).json({ message: 'Page not found' });
    return res.json({ message: 'Page deleted', id: removed._id });
  } catch (err) {
    console.error('deletePage error', err);
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
}
