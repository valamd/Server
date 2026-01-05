
import mongoose from "mongoose";
import { v4 as uuidv4 } from "uuid";
import slugify from "slugify";

const subCategorySchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    slug: {
        type: String,
        unique: true,
        sparse: true,
        trim: true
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
    description: { // 👈 ADD: Optional description field
        type: String,
        default: ""
    },
    category: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "category"
    }]
}, {
    timestamps: true
});

// 👇 AUTO-GENERATE SLUG BEFORE SAVING
subCategorySchema.pre("save", function(next) {
    if (this.name && (!this.slug || this.isModified("name"))) {
        const baseSlug = slugify(this.name, { 
            lower: true, 
            strict: true,
            remove: /[*+~.()'"!:@]/g 
        });
        
        const uniqueId = uuidv4().slice(0, 8);
        this.slug = `${baseSlug}-${uniqueId}`;
    }
    next();
});

// Index for faster slug queries
subCategorySchema.index({ slug: 1 });

const SubCategoryModel = mongoose.model('subCategory', subCategorySchema);
export default SubCategoryModel;