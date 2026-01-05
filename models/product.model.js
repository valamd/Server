

import mongoose from "mongoose";
import { v4 as uuidv4 } from "uuid";
import slugify from "slugify";

const fileSchema = new mongoose.Schema({
  id: { type: String, default: uuidv4 },
  originalName: { type: String, required: true },
  r2Key: { type: String, required: true },
  size: { type: Number, required: true },
  mimeType: { type: String, required: true },
  uploadedAt: { type: Date, default: Date.now },
});

fileSchema.set("toJSON", {
  transform: (_, ret) => {
    delete ret._id;
    delete ret.__v;
  }
});

const productSchema = new mongoose.Schema({
  name: { type: String, required: true },
  slug: { type: String, unique: true, sparse: true }, 
  
  
  // 👈 ADD SLUG FIELD



  image: [{
    key: { type: String, required: true },
    url: { type: String, required: true },
    originalName: { type: String, required: true },
    size: { type: Number, required: true },
    mimeType: { type: String, required: true },
    uploadedAt: { type: Date, default: Date.now }
  }],




  category: [
    { type: mongoose.Schema.ObjectId, ref: "category" }
  ],
  subCategory: [
    { type: mongoose.Schema.ObjectId, ref: "subCategory" }
  ],
  extension: { type: String, default: "" },
  price: { type: Number, default: null },
  discount: { type: Number, default: null },
  description: { type: String, default: "" },
  more_details: { type: Object, default: {} },
  publish: { type: Boolean, default: true },

  // old model info (optional)
  model: {
    originalFile: { type: String },
    fileKey: { type: String },
    fileType: { type: String },
    name: { type: String },
    description: { type: String }
  },

  // embed multiple files directly
  files: [fileSchema],

}, {
  timestamps: true
});

// 👇 AUTO-GENERATE SLUG BEFORE SAVING
productSchema.pre("save", function(next) {
  if (this.name && (!this.slug || this.isModified("name"))) {
    const baseSlug = slugify(this.name, { 
      lower: true, 
      strict: true,
      remove: /[*+~.()'"!:@]/g 
    });
    
    // Add UUID for uniqueness (like Sketchfab)
    const uniqueId = uuidv4().slice(0, 12);
    this.slug = `${baseSlug}-${uniqueId}`;
  }
  next();
});

// text index for search
productSchema.index(
  { name: "text", description: "text" },
  { weights: { name: 10, description: 5 }
});

// 👇 ADD INDEX FOR SLUG FOR FAST LOOKUPS
productSchema.index({ slug: 1 });

const ProductModel = mongoose.model('product', productSchema);
export default ProductModel;