const mongoose = require('mongoose');

const wishlistSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    furniture: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Furniture',
      required: true,
    },
    notes: { type: String, maxlength: 500, default: '' },
  },
  { timestamps: true }
);

// One wishlist entry per user-furniture pair
wishlistSchema.index({ user: 1, furniture: 1 }, { unique: true });

module.exports = mongoose.model('Wishlist', wishlistSchema);
