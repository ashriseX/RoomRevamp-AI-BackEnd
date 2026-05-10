const mongoose = require('mongoose');

const analysisSchema = new mongoose.Schema(
  {
    room: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room',
      required: true,
      index: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // ── Core results ───────────────────────────────────────────────────────────
    status: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed'],
      default: 'pending',
    },
    accuracy: { type: Number, min: 0, max: 1, default: null },

    dimensions: {
      width: Number,
      length: Number,
      height: Number,
      unit: { type: String, default: 'meters' },
      squareFootage: Number,
    },

    detectedObjects: [
      {
        label: String,
        confidence: Number,
        boundingBox: { x: Number, y: Number, width: Number, height: Number },
        _id: false,
      },
    ],

    // Full layout map — walls, doors, windows, structural elements
    layoutMapJson: { type: mongoose.Schema.Types.Mixed, default: null },

    lightingCondition: { type: String, enum: ['good', 'medium', 'poor', null], default: null },
    styleDetected: { type: String, default: null },   // e.g. "Modern minimalist"
    processingTimeMs: { type: Number, default: null },
    errorMessage: { type: String, default: null },
    analyzedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Analysis', analysisSchema);
