const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Project title is required'],
      trim: true,
      maxlength: [150, 'Title cannot exceed 150 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
      default: '',
    },
    // Linked room (optional — project may exist before a room is analysed)
    room: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room',
      default: null,
    },
    // Furniture items saved to this project
    furnitureItems: [
      {
        furniture: { type: mongoose.Schema.Types.ObjectId, ref: 'Furniture' },
        quantity: { type: Number, default: 1, min: 1 },
        notes: { type: String, maxlength: 200, default: '' },
        _id: false,
      },
    ],
    // Arbitrary JSON for client-side canvas / layout data
    layoutData: { type: mongoose.Schema.Types.Mixed, default: null },
    status: {
      type: String,
      enum: ['draft', 'in_progress', 'completed'],
      default: 'draft',
    },
    tags: { type: [String], default: [] },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Project', projectSchema);
