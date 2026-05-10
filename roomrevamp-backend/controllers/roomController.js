const path     = require('path');
const fs       = require('fs');
const Room     = require('../models/Room');
const Analysis = require('../models/Analysis');
const { analyzeRoomImage } = require('../utils/mockAiAnalysis');
const { success, created, fail, paginated } = require('../utils/response');

// ─── POST /api/rooms/upload ──────────────────────────────────────────────────
exports.uploadRoomImage = async (req, res, next) => {
  try {
    if (!req.file) {
      return fail(res, 'No image file provided. Please upload a JPG or PNG image.');
    }

    const { title, captureMethod } = req.body;

    const room = await Room.create({
      owner:          req.user.id,
      title:          title || 'Untitled Room',
      imageUrl:       `/uploads/rooms/${req.file.filename}`,
      imageName:      req.file.originalname,
      imageSize:      req.file.size,
      captureMethod:  captureMethod || 'upload',
      analysisStatus: 'pending',
    });

    created(res, { room }, 'Room image uploaded successfully. Ready for analysis.');
  } catch (err) {
    // Delete orphaned file if DB write fails
    if (req.file) {
      fs.unlink(req.file.path, () => {});
    }
    next(err);
  }
};

// ─── POST /api/rooms/:id/analyze ────────────────────────────────────────────
exports.analyzeRoom = async (req, res, next) => {
  let imagePath = null;

  try {
    const room = await Room.findOne({ _id: req.params.id, owner: req.user.id });
    if (!room) {
      return fail(res, 'Room not found or access denied.', 404);
    }

    if (room.analysisStatus === 'processing') {
      return fail(res, 'Analysis is already in progress for this room.', 409);
    }

    if (room.analysisStatus === 'completed') {
      const existing = await Analysis.findOne({ room: room._id }).sort({ createdAt: -1 });
      return success(res, {
        roomId:          room._id,
        room,
        analysis:        existing,
        detectedObjects: existing?.detectedObjects || [],
        dimensions:      existing?.dimensions      || {},
        recommendations: existing?.recommendations || [],
        confidence:      existing?.accuracy        || 0,
      }, 'Analysis already completed. Returning existing results.');
    }

    // Mark processing
    room.analysisStatus = 'processing';
    await room.save();

    const analysis = await Analysis.create({
      room:   room._id,
      owner:  req.user.id,
      status: 'processing',
    });

    // Resolve image path before analysis (needed for cleanup on error)
    imagePath = path.join(__dirname, '..', room.imageUrl);

    // ── Run analysis ──────────────────────────────────────────────────────────
    const aiResult = await analyzeRoomImage(imagePath);

    const threshold = parseFloat(process.env.AI_CONFIDENCE_THRESHOLD || '0.75');
    if (!aiResult.success || aiResult.accuracy < threshold) {
      room.analysisStatus = 'failed';
      room.analysisError  = `AI confidence too low (${aiResult.accuracy}). Please retake with better lighting.`;
      await room.save();

      analysis.status       = 'failed';
      analysis.errorMessage = room.analysisError;
      await analysis.save();

      // Remove uploaded image on low-confidence failure
      if (imagePath && fs.existsSync(imagePath)) {
        fs.unlink(imagePath, () => {});
      }

      return fail(res, room.analysisError, 422);
    }

    // ── Persist results ───────────────────────────────────────────────────────
    const now = new Date();

    room.analysisStatus   = 'completed';
    room.analysisAccuracy = aiResult.accuracy;
    room.dimensions       = aiResult.dimensions;
    room.detectedObjects  = aiResult.detectedObjects;
    room.layoutMapJson    = aiResult.layoutMapJson;
    room.lightingCondition = aiResult.lightingCondition;
    room.analysisError    = null;
    room.analyzedAt       = now;
    await room.save();

    analysis.status           = 'completed';
    analysis.accuracy         = aiResult.accuracy;
    analysis.dimensions       = aiResult.dimensions;
    analysis.detectedObjects  = aiResult.detectedObjects;
    analysis.layoutMapJson    = aiResult.layoutMapJson;
    analysis.lightingCondition = aiResult.lightingCondition;
    analysis.styleDetected    = aiResult.styleDetected;
    analysis.recommendations  = aiResult.recommendations;
    analysis.processingTimeMs = aiResult.processingTimeMs;
    analysis.analyzedAt       = now;
    await analysis.save();

    // ── Response: include all fields the frontend expects ─────────────────────
    return success(res, {
      roomId:          room._id,
      room,
      analysis,
      detectedObjects: aiResult.detectedObjects,
      dimensions:      aiResult.dimensions,
      recommendations: aiResult.recommendations,
      confidence:      aiResult.accuracy,
    }, 'Room analysis completed successfully.');

  } catch (err) {
    // On unexpected error: rollback status AND remove uploaded image
    try {
      await Room.findByIdAndUpdate(req.params.id, {
        analysisStatus: 'failed',
        analysisError:  'Unexpected server error during analysis.',
      });
    } catch (_) {}

    if (imagePath && fs.existsSync(imagePath)) {
      fs.unlink(imagePath, () => {});
    }

    next(err);
  }
};

// ─── GET /api/rooms ──────────────────────────────────────────────────────────
exports.getMyRooms = async (req, res, next) => {
  try {
    const page  = Math.max(1, parseInt(req.query.page)  || 1);
    const limit = Math.min(50, parseInt(req.query.limit) || 10);
    const skip  = (page - 1) * limit;

    const filter = { owner: req.user.id };
    if (req.query.status) filter.analysisStatus = req.query.status;

    const [rooms, total] = await Promise.all([
      Room.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Room.countDocuments(filter),
    ]);

    paginated(res, { rooms }, total, page, limit, 'Rooms fetched successfully.');
  } catch (err) {
    next(err);
  }
};

// ─── GET /api/rooms/:id ──────────────────────────────────────────────────────
exports.getRoomById = async (req, res, next) => {
  try {
    const room = await Room.findOne({ _id: req.params.id, owner: req.user.id });
    if (!room) return fail(res, 'Room not found.', 404);
    success(res, { room });
  } catch (err) {
    next(err);
  }
};

// ─── GET /api/rooms/:id/analysis ────────────────────────────────────────────
exports.getRoomAnalysis = async (req, res, next) => {
  try {
    const room = await Room.findOne({ _id: req.params.id, owner: req.user.id });
    if (!room) return fail(res, 'Room not found.', 404);

    if (room.analysisStatus !== 'completed') {
      return fail(res, `Analysis not yet complete. Current status: ${room.analysisStatus}`, 400);
    }

    const analysis = await Analysis.findOne({ room: room._id }).sort({ createdAt: -1 });
    success(res, {
      roomId:          room._id,
      room,
      analysis,
      detectedObjects: analysis?.detectedObjects || [],
      dimensions:      analysis?.dimensions      || {},
      recommendations: analysis?.recommendations || [],
      confidence:      analysis?.accuracy        || 0,
    }, 'Analysis results fetched.');
  } catch (err) {
    next(err);
  }
};

// ─── DELETE /api/rooms/:id ───────────────────────────────────────────────────
exports.deleteRoom = async (req, res, next) => {
  try {
    const room = await Room.findOne({ _id: req.params.id, owner: req.user.id });
    if (!room) return fail(res, 'Room not found.', 404);

    const imagePath = path.join(__dirname, '..', room.imageUrl);
    if (fs.existsSync(imagePath)) {
      fs.unlink(imagePath, () => {});
    }

    await Analysis.deleteMany({ room: room._id });
    await room.deleteOne();

    success(res, {}, 'Room deleted successfully.');
  } catch (err) {
    next(err);
  }
};
