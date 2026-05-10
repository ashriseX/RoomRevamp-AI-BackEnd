const mongoose = require('mongoose');

// ─── Detected object sub-schema ───────────────────────────────────────────────
const detectedObjectSchema = new mongoose.Schema(
  {
    label: { type: String, required: true },           // e.g. "sofa", "door", "window"
    confidence: { type: Number, min: 0, max: 1 },      // 0.0 – 1.0
    boundingBox: {
      x: Number,   // top-left x (% of image width)
      y: Number,   // top-left y (% of image height)
      width: Number,
      height: Number,
    },
  },
  { _id: false }
);

// ─── Room dimensions sub-schema ───────────────────────────────────────────────
const dimensionsSchema = new mongoose.Schema(
  {
    width: { type: Number, default: null },   // metres
    length: { type: Number, default: null },  // metres
    height: { type: Number, default: null },  // metres
    unit: { type: String, default: 'meters' },
    squareFootage: { type: Number, default: null },
  },
  { _id: false }
);

// ─── Room schema ──────────────────────────────────────────────────────────────
const roomSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      default: 'Untitled Room',
      trim: true,
      maxlength: 150,
    },

    // ── Upload info ────────────────────────────────────────────────────────────
    imageUrl: { type: String, required: true },       // local path or CDN URL
    imageName: { type: String },
    imageSize: { type: Number },                       // bytes
    captureMethod: {
      type: String,
      enum: ['camera', 'upload'],
      required: true,
    },

    // ── Analysis results ───────────────────────────────────────────────────────
    analysisStatus: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed'],
      default: 'pending',
      index: true,
    },
    analysisAccuracy: { type: Number, min: 0, max: 1, default: null },
    dimensions: { type: dimensionsSchema, default: () => ({}) },
    detectedObjects: { type: [detectedObjectSchema], default: [] },
    layoutMapJson: { type: mongoose.Schema.Types.Mixed, default: null },
    lightingCondition: {
      type: String,
      enum: ['good', 'poor', 'medium', null],
      default: null,
    },
    analysisError: { type: String, default: null },
    analyzedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Room', roomSchema);
