const path = require('path');
const fs = require('fs');
const Furniture = require('../models/Furniture');
const Wishlist = require('../models/Wishlist');
const { success, created, fail, paginated } = require('../utils/response');

// ─── GET /api/furniture ──────────────────────────────────────────────────────
// Browse catalog with filtering, search, sorting, pagination
exports.getAllFurniture = async (req, res, next) => {
  try {
    const {
      search, category, style, brand, color,
      minPrice, maxPrice, inStock,
      sortBy = 'createdAt', order = 'desc',
      page = 1, limit = 12,
      featured,
    } = req.query;

    const filter = {};

    // ── Text search ────────────────────────────────────────────────────────────
    if (search && search.trim()) {
      filter.$text = { $search: search.trim() };
    }

    // ── Enum filters ───────────────────────────────────────────────────────────
    if (category) filter.category = category;
    if (style)    filter.style = style;
    if (brand)    filter.brand = new RegExp(brand, 'i');
    if (color)    filter['colorVariants.name'] = new RegExp(color, 'i');
    if (featured === 'true') filter.isFeatured = true;
    if (inStock !== undefined) filter.inStock = inStock === 'true';

    // ── Price range ────────────────────────────────────────────────────────────
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = parseFloat(minPrice);
      if (maxPrice) filter.price.$lte = parseFloat(maxPrice);
    }

    const skip        = (Math.max(1, parseInt(page)) - 1) * Math.min(50, parseInt(limit));
    const limitParsed = Math.min(50, parseInt(limit));

    // Build sort object
    const validSortFields = ['price', 'rating', 'name', 'createdAt', 'reviewCount'];
    const sortField = validSortFields.includes(sortBy) ? sortBy : 'createdAt';
    const sortOrder = order === 'asc' ? 1 : -1;
    const sort = { [sortField]: sortOrder };

    // Text search scores — boost relevance when searching
    if (search) sort.score = { $meta: 'textScore' };

    const [furniture, total] = await Promise.all([
      Furniture.find(filter, search ? { score: { $meta: 'textScore' } } : {})
        .sort(sort)
        .skip(skip)
        .limit(limitParsed),
      Furniture.countDocuments(filter),
    ]);

    paginated(res, { furniture }, total, page, limitParsed, 'Furniture catalog fetched.');
  } catch (err) {
    next(err);
  }
};

// ─── GET /api/furniture/:id ──────────────────────────────────────────────────
exports.getFurnitureById = async (req, res, next) => {
  try {
    const item = await Furniture.findById(req.params.id);
    if (!item) return fail(res, 'Furniture item not found.', 404);
    success(res, { furniture: item });
  } catch (err) {
    next(err);
  }
};

// ─── GET /api/furniture/filters/options ──────────────────────────────────────
// Returns available filter values (categories, styles, brands, price range)
exports.getFilterOptions = async (req, res, next) => {
  try {
    const [categories, styles, brands, priceRange] = await Promise.all([
      Furniture.distinct('category'),
      Furniture.distinct('style'),
      Furniture.distinct('brand'),
      Furniture.aggregate([
        { $group: { _id: null, min: { $min: '$price' }, max: { $max: '$price' } } },
      ]),
    ]);

    success(res, {
      filters: {
        categories: categories.sort(),
        styles: styles.sort(),
        brands: brands.filter(Boolean).sort(),
        priceRange: priceRange[0] ? { min: priceRange[0].min, max: priceRange[0].max } : { min: 0, max: 10000 },
      },
    });
  } catch (err) {
    next(err);
  }
};

// ─── POST /api/furniture  (admin only) ───────────────────────────────────────
exports.createFurniture = async (req, res, next) => {
  try {
    if (!req.file) return fail(res, 'Product image is required.');

    const data = {
      ...req.body,
      imageUrl: `/uploads/furniture/${req.file.filename}`,
      addedBy: req.user.id,
    };

    // Parse JSON fields sent as strings from multipart form
    if (typeof data.dimensions === 'string')   data.dimensions = JSON.parse(data.dimensions);
    if (typeof data.colorVariants === 'string') data.colorVariants = JSON.parse(data.colorVariants);
    if (typeof data.tags === 'string')          data.tags = JSON.parse(data.tags);

    const furniture = await Furniture.create(data);
    created(res, { furniture }, 'Furniture item created successfully.');
  } catch (err) {
    if (req.file) fs.unlink(req.file.path, () => {});
    next(err);
  }
};

// ─── PUT /api/furniture/:id  (admin only) ────────────────────────────────────
exports.updateFurniture = async (req, res, next) => {
  try {
    const updates = { ...req.body };

    if (req.file) {
      // Replace image — delete old one
      const existing = await Furniture.findById(req.params.id);
      if (existing && existing.imageUrl) {
        const oldPath = path.join(__dirname, '..', existing.imageUrl);
        if (fs.existsSync(oldPath)) fs.unlink(oldPath, () => {});
      }
      updates.imageUrl = `/uploads/furniture/${req.file.filename}`;
    }

    if (typeof updates.dimensions === 'string')   updates.dimensions = JSON.parse(updates.dimensions);
    if (typeof updates.colorVariants === 'string') updates.colorVariants = JSON.parse(updates.colorVariants);
    if (typeof updates.tags === 'string')          updates.tags = JSON.parse(updates.tags);

    const furniture = await Furniture.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });
    if (!furniture) return fail(res, 'Furniture item not found.', 404);

    success(res, { furniture }, 'Furniture item updated successfully.');
  } catch (err) {
    next(err);
  }
};

// ─── DELETE /api/furniture/:id  (admin only) ─────────────────────────────────
exports.deleteFurniture = async (req, res, next) => {
  try {
    const item = await Furniture.findById(req.params.id);
    if (!item) return fail(res, 'Furniture item not found.', 404);

    const imgPath = path.join(__dirname, '..', item.imageUrl);
    if (fs.existsSync(imgPath)) fs.unlink(imgPath, () => {});

    await Wishlist.deleteMany({ furniture: item._id });
    await item.deleteOne();

    success(res, {}, 'Furniture item deleted successfully.');
  } catch (err) {
    next(err);
  }
};

// ─── POST /api/furniture/:id/wishlist ────────────────────────────────────────
// Toggle wishlist (add if absent, remove if present)
exports.toggleWishlist = async (req, res, next) => {
  try {
    const item = await Furniture.findById(req.params.id);
    if (!item) return fail(res, 'Furniture item not found.', 404);

    const existing = await Wishlist.findOne({ user: req.user.id, furniture: item._id });
    if (existing) {
      await existing.deleteOne();
      return success(res, { wishlisted: false }, 'Removed from wishlist.');
    }

    const entry = await Wishlist.create({
      user: req.user.id,
      furniture: item._id,
      notes: req.body.notes || '',
    });

    success(res, { wishlisted: true, entry }, 'Added to wishlist.');
  } catch (err) {
    next(err);
  }
};

// ─── GET /api/furniture/wishlist/my ──────────────────────────────────────────
exports.getMyWishlist = async (req, res, next) => {
  try {
    const page  = Math.max(1, parseInt(req.query.page)  || 1);
    const limit = Math.min(50, parseInt(req.query.limit) || 12);
    const skip  = (page - 1) * limit;

    const [wishlist, total] = await Promise.all([
      Wishlist.find({ user: req.user.id })
        .populate('furniture')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Wishlist.countDocuments({ user: req.user.id }),
    ]);

    paginated(res, { wishlist }, total, page, limit, 'Wishlist fetched.');
  } catch (err) {
    next(err);
  }
};

// ─── DELETE /api/furniture/wishlist/:wishlistId ───────────────────────────────
exports.removeFromWishlist = async (req, res, next) => {
  try {
    const entry = await Wishlist.findOneAndDelete({
      _id: req.params.wishlistId,
      user: req.user.id,
    });
    if (!entry) return fail(res, 'Wishlist entry not found.', 404);
    success(res, {}, 'Removed from wishlist.');
  } catch (err) {
    next(err);
  }
};
