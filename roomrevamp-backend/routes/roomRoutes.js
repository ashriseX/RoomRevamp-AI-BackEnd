const express = require('express');
const router = express.Router();
const { body, param } = require('express-validator');
const roomController = require('../controllers/roomController');
const { protect } = require('../middleware/auth');
const { uploadRoom } = require('../config/multer');
const validate = require('../middleware/validate');

// All room routes require authentication
router.use(protect);

// ── Upload validation ─────────────────────────────────────────────────────────
const uploadRules = [
  body('title').optional().trim().isLength({ max: 150 }).withMessage('Title too long'),
  body('captureMethod')
    .optional()
    .isIn(['camera', 'upload'])
    .withMessage('captureMethod must be camera or upload'),
];

const idRule = [param('id').isMongoId().withMessage('Invalid room ID')];

// ── Routes ────────────────────────────────────────────────────────────────────

// POST /api/rooms/upload — upload room image
router.post(
  '/upload',
  uploadRoom.single('image'),
  uploadRules,
  validate,
  roomController.uploadRoomImage
);

// GET /api/rooms — list user's rooms
router.get('/', roomController.getMyRooms);

// GET /api/rooms/:id — get single room
router.get('/:id', idRule, validate, roomController.getRoomById);

// POST /api/rooms/:id/analyze — trigger AI analysis
router.post('/:id/analyze', idRule, validate, roomController.analyzeRoom);

// GET /api/rooms/:id/analysis — fetch analysis results
router.get('/:id/analysis', idRule, validate, roomController.getRoomAnalysis);

// DELETE /api/rooms/:id — delete room + image + analysis
router.delete('/:id', idRule, validate, roomController.deleteRoom);

module.exports = router;
