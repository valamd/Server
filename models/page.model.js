// models/page.model.js
import mongoose from 'mongoose';

const PageSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true, trim: true },
  content: { type: String, required: true },
  updatedAt: { type: Date, default: Date.now },
});

// update 'updatedAt' on save/update
PageSchema.pre('save', function(next){
  this.updatedAt = Date.now();
  next();
});

PageSchema.pre('findOneAndUpdate', function(next){
  this._update.updatedAt = Date.now();
  next();
});

export const Page = mongoose.model('Page', PageSchema);
