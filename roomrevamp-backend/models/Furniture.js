const mongoose = require('mongoose');

// ─── Dimension sub-schema ─────────────────────────────────────────────────────
const dimSchema = new mongoose.Schema(
  {
    width: { type: Number, default: null },   // cm
    depth: { type: Number, default: null },   // cm
    height: { type: Number, default: null },  // cm
    unit: { type: String, default: 'cm' },
  },
  { _id: false }
);

// ─── Color variant sub-schema ─────────────────────────────────────────────────
const colorVariantSchema = new mongoose.Schema(
  {
    name: String,
    hex: String,
    imageUrl: String,
  },
  { _id: false }
);

// ─── Furniture (catalog item) schema ─────────────────────────────────────────
const furnitureSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: 200,
      index: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    category: {
      type: String,
      required: true,
      enum: ['sofa', 'bed', 'table', 'chair', 'wardrobe', 'lamp', 'rug', 'shelf',
             'desk', 'cabinet', 'decor', 'other'],
      index: true,
    },
    style: {
      type: String,
      required: true,
      enum: ['modern', 'scandinavian', 'industrial', 'bohemian', 'rustic',
             'minimalist', 'classic', 'contemporary', 'other'],
      index: true,
    },
    brand: { type: String, trim: true, default: null },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price cannot be negative'],
    },
    currency: {
      type: String,
      enum: ['PKR', 'USD'],
      default: 'USD',
    },
    imageUrl: { type: String, required: true },
    galleryImages: { type: [String], default: [] },
    colorVariants: { type: [colorVariantSchema], default: [] },
    dimensions: { type: dimSchema, default: () => ({}) },
    material: { type: String, default: null },
    tags: { type: [String], default: [], index: true },
    vendorLink: { type: String, default: null },
    inStock: { type: Boolean, default: true },
    isFeatured: { type: Boolean, default: false },
    rating: { type: Number, min: 0, max: 5, default: 0 },
    reviewCount: { type: Number, default: 0 },
    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

// ─── Text index for search ────────────────────────────────────────────────────
furnitureSchema.index({ name: 'text', description: 'text', tags: 'text', brand: 'text' });

module.exports = mongoose.model('Furniture', furnitureSchema);
