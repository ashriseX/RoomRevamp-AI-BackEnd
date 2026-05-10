const express     = require('express');
const router      = express.Router();
const rateLimit   = require('express-rate-limit');
const { body }    = require('express-validator');
const authController = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const validate    = require('../middleware/validate');

// ── Rate limiters (login & register only) ─────────────────────────────────────
const authLimiter = rateLimit({
  windowMs:         15 * 60 * 1000, // 15 minutes
  max:              20,              // 20 attempts per window per IP
  standardHeaders:  true,
  legacyHeaders:    false,
  message: { success: false, message: 'Too many attempts. Please try again in 15 minutes.' },
});

// ── Validation rules ──────────────────────────────────────────────────────────
const registerRules = [
  body('fullName').optional().trim().isLength({ max: 100 }),
  body('name').optional().trim().isLength({ max: 100 }),
  body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('role')
    .optional()
    .isIn(['homeowner', 'designer', 'enthusiast'])
    .withMessage('Role must be homeowner, designer, or enthusiast'),
];

const loginRules = [
  body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
];

// ── Routes ────────────────────────────────────────────────────────────────────
router.post('/register', authLimiter, registerRules, validate, authController.register);
router.post('/login',    authLimiter, loginRules,    validate, authController.login);
router.get('/me',        protect,                              authController.getMe);
router.put('/me',        protect,                              authController.updateMe);
router.post('/logout',   protect,                              authController.logout);

module.exports = router;
