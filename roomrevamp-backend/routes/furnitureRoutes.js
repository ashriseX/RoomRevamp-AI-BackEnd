const express = require('express');
const router = express.Router();
const { body, param, query } = require('express-validator');
const furnitureController = require('../controllers/furnitureController');
const { protect, authorize } = require('../middleware/auth');
const { uploadFurniture } = require('../config/multer');
const validate = require('../middleware/validate');

// ── Reusable validation ───────────────────────────────────────────────────────
const idRule = [param('id').isMongoId().withMessage('Invalid furniture ID')];

const createRules = [
  body('name').trim().notEmpty().withMessage('Product name is required'),
  body('category')
    .isIn(['sofa','bed','table','chair','wardrobe','lamp','rug','shelf','desk','cabinet','decor','other'])
    .withMessage('Invalid category'),
  body('style')
    .isIn(['modern','scandinavian','industrial','bohemian','rustic','minimalist','classic','contemporary','other'])
    .withMessage('Invalid style'),
  body('price').isFloat({ min: 0 }).withMessage('Price must be a non-negative number'),
  body('currency').optional().isIn(['PKR', 'USD']).withMessage('Currency must be PKR or USD'),
];

// ─────────────────────────────────────────────────────────────────────────────
// PUBLIC routes (no auth required)
// ─────────────────────────────────────────────────────────────────────────────

// GET /api/furniture/filters/options — available filter values
router.get('/filters/options', furnitureController.getFilterOptions);

// GET /api/furniture/search — search alias (delegates to getAllFurniture with ?search=)
// NOTE: must be declared before /:id to avoid "search" being treated as a MongoId
router.get('/search', (req, res, next) => {
  if (req.query.q) req.query.search = req.query.q;
  furnitureController.getAllFurniture(req, res, next);
});

// ─────────────────────────────────────────────────────────────────────────────
// PROTECTED routes (JWT required) — declare BEFORE /:id to prevent shadowing
// ─────────────────────────────────────────────────────────────────────────────

// GET  /api/furniture/wishlist/my — my wishlist
router.get('/wishlist/my', protect, furnitureController.getMyWishlist);

// DELETE /api/furniture/wishlist/:wishlistId — remove wishlist entry
router.delete(
  '/wishlist/:wishlistId',
  protect,
  [param('wishlistId').isMongoId().withMessage('Invalid wishlist ID')],
  validate,
  furnitureController.removeFromWishlist
);

// GET /api/furniture — browse with filters
router.get('/', furnitureController.getAllFurniture);

// GET /api/furniture/:id — product detail
router.get('/:id', idRule, validate, furnitureController.getFurnitureById);

// POST /api/furniture/:id/wishlist — toggle wishlist
router.post('/:id/wishlist', protect, idRule, validate, furnitureController.toggleWishlist);

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN routes (admin role required)
// ─────────────────────────────────────────────────────────────────────────────

// POST /api/furniture — create new catalog item
router.post(
  '/',
  protect,
  authorize('admin'),
  uploadFurniture.single('image'),
  createRules,
  validate,
  furnitureController.createFurniture
);

// PUT /api/furniture/:id — update catalog item
router.put(
  '/:id',
  protect,
  authorize('admin'),
  uploadFurniture.single('image'),
  idRule,
  validate,
  furnitureController.updateFurniture
);

// DELETE /api/furniture/:id — delete catalog item
router.delete(
  '/:id',
  protect,
  authorize('admin'),
  idRule,
  validate,
  furnitureController.deleteFurniture
);

module.exports = router;
