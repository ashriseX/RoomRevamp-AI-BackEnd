const multer = require('multer');
const path = require('path');
const fs = require('fs');

// ─── Ensure upload dirs exist ───────────────────────────────────────────────
const ensureDir = (dir) => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
};

// ─── Storage: Room images ────────────────────────────────────────────────────
const roomStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, '..', process.env.UPLOAD_PATH || 'uploads', 'rooms');
    ensureDir(dir);
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const unique = `room_${req.user.id}_${Date.now()}${path.extname(file.originalname)}`;
    cb(null, unique);
  },
});

// ─── Storage: Furniture images ───────────────────────────────────────────────
const furnitureStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, '..', process.env.UPLOAD_PATH || 'uploads', 'furniture');
    ensureDir(dir);
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const unique = `furniture_${Date.now()}_${Math.round(Math.random() * 1e6)}${path.extname(file.originalname)}`;
    cb(null, unique);
  },
});

// ─── File filter: images only ────────────────────────────────────────────────
const imageFileFilter = (req, file, cb) => {
  const allowed = /jpeg|jpg|png|webp/;
  const extOk = allowed.test(path.extname(file.originalname).toLowerCase());
  const mimeOk = allowed.test(file.mimetype);
  if (extOk && mimeOk) {
    cb(null, true);
  } else {
    cb(new Error('Only JPG, PNG, and WEBP images are allowed'), false);
  }
};

const maxSize = parseInt(process.env.MAX_FILE_SIZE_MB || '10') * 1024 * 1024;

const uploadRoom = multer({
  storage: roomStorage,
  limits: { fileSize: maxSize },
  fileFilter: imageFileFilter,
});

const uploadFurniture = multer({
  storage: furnitureStorage,
  limits: { fileSize: maxSize },
  fileFilter: imageFileFilter,
});

module.exports = { uploadRoom, uploadFurniture };
