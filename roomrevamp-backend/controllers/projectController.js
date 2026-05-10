const Project = require('../models/Project');
const { success, created, fail, paginated } = require('../utils/response');

// ─── POST /api/projects ──────────────────────────────────────────────────────
exports.createProject = async (req, res, next) => {
  try {
    const { title, description, room, furnitureItems, layoutData, status, tags } = req.body;
    const project = await Project.create({
      owner: req.user.id,
      title,
      description,
      room: room || null,
      furnitureItems: furnitureItems || [],
      layoutData: layoutData || null,
      status: status || 'draft',
      tags: tags || [],
    });
    created(res, { project }, 'Project saved successfully.');
  } catch (err) {
    next(err);
  }
};

// ─── GET /api/projects ───────────────────────────────────────────────────────
exports.getMyProjects = async (req, res, next) => {
  try {
    const page  = Math.max(1, parseInt(req.query.page)  || 1);
    const limit = Math.min(50, parseInt(req.query.limit) || 12);
    const skip  = (page - 1) * limit;

    const filter = { owner: req.user.id };
    if (req.query.status) filter.status = req.query.status;

    const [projects, total] = await Promise.all([
      Project.find(filter)
        .populate('room', 'title imageUrl analysisStatus')
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(limit),
      Project.countDocuments(filter),
    ]);

    paginated(res, { projects }, total, page, limit, 'Projects fetched successfully.');
  } catch (err) {
    next(err);
  }
};

// ─── GET /api/projects/:id ───────────────────────────────────────────────────
exports.getProjectById = async (req, res, next) => {
  try {
    const project = await Project.findOne({ _id: req.params.id, owner: req.user.id })
      .populate('room', 'title imageUrl analysisStatus dimensions detectedObjects')
      .populate('furnitureItems.furniture', 'name imageUrl price currency category style');

    if (!project) return fail(res, 'Project not found.', 404);
    success(res, { project });
  } catch (err) {
    next(err);
  }
};

// ─── PUT /api/projects/:id ───────────────────────────────────────────────────
exports.updateProject = async (req, res, next) => {
  try {
    const allowed = ['title', 'description', 'room', 'furnitureItems', 'layoutData', 'status', 'tags'];
    const updates = {};
    allowed.forEach((field) => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });

    const project = await Project.findOneAndUpdate(
      { _id: req.params.id, owner: req.user.id },
      updates,
      { new: true, runValidators: true }
    );

    if (!project) return fail(res, 'Project not found.', 404);
    success(res, { project }, 'Project updated successfully.');
  } catch (err) {
    next(err);
  }
};

// ─── DELETE /api/projects/:id ────────────────────────────────────────────────
exports.deleteProject = async (req, res, next) => {
  try {
    const project = await Project.findOneAndDelete({ _id: req.params.id, owner: req.user.id });
    if (!project) return fail(res, 'Project not found.', 404);
    success(res, {}, 'Project deleted successfully.');
  } catch (err) {
    next(err);
  }
};
