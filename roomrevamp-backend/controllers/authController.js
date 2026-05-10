const mongoose = require('mongoose');
const User = require('../models/User');
const { sendTokenResponse } = require('../utils/tokenUtils');
const { success, fail } = require('../utils/response');

// ─── POST /api/auth/register ─────────────────────────────────────────────────
exports.register = async (req, res, next) => {
  try {
    // Check DB is connected before attempting write
    if (mongoose.connection.readyState !== 1) {
      return fail(res, 'Database is unavailable. Please try again shortly.', 503);
    }

    const { fullName, name, email, password, role } = req.body;
    // Accept both "fullName" (API standard) and "name" (frontend field)
    const resolvedName = fullName || name;

    if (!resolvedName || !resolvedName.trim()) {
      return fail(res, 'Full name is required.');
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return fail(res, 'An account with this email already exists.', 409);
    }

    const user = await User.create({
      fullName: resolvedName.trim(),
      email,
      password,
      role: role || 'homeowner',
    });

    sendTokenResponse(user, 201, res, 'Account created successfully.');
  } catch (err) {
    // Mongoose validation errors → readable message
    if (err.name === 'ValidationError') {
      const message = Object.values(err.errors).map((e) => e.message).join(', ');
      return fail(res, message, 400);
    }
    // Duplicate key (race condition)
    if (err.code === 11000) {
      return fail(res, 'An account with this email already exists.', 409);
    }
    next(err);
  }
};

// ─── POST /api/auth/login ────────────────────────────────────────────────────
exports.login = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return fail(res, 'Database is unavailable. Please try again shortly.', 503);
    }

    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.matchPassword(password))) {
      return fail(res, 'Invalid email or password.', 401);
    }

    if (!user.isActive) {
      return fail(res, 'Account has been deactivated. Contact support.', 403);
    }

    sendTokenResponse(user, 200, res, 'Logged in successfully.');
  } catch (err) {
    next(err);
  }
};

// ─── GET /api/auth/me ────────────────────────────────────────────────────────
exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    success(res, { user });
  } catch (err) {
    next(err);
  }
};

// ─── PUT /api/auth/me ────────────────────────────────────────────────────────
exports.updateMe = async (req, res, next) => {
  try {
    const allowed = ['fullName', 'currency', 'stylePreferences'];
    const updates = {};
    allowed.forEach((field) => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });

    const user = await User.findByIdAndUpdate(req.user.id, updates, {
      new: true,
      runValidators: true,
    });

    success(res, { user }, 'Profile updated successfully.');
  } catch (err) {
    if (err.name === 'ValidationError') {
      const message = Object.values(err.errors).map((e) => e.message).join(', ');
      return fail(res, message, 400);
    }
    next(err);
  }
};

// ─── POST /api/auth/logout ───────────────────────────────────────────────────
exports.logout = (req, res) => {
  success(res, {}, 'Logged out successfully.');
};
