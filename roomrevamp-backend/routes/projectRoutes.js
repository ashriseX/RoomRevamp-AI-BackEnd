const express = require('express');
const router = express.Router();
const { body, param } = require('express-validator');
const projectController = require('../controllers/projectController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');

// All project routes require authentication
router.use(protect);

const idRule = [param('id').isMongoId().withMessage('Invalid project ID')];

const createRules = [
  body('title').trim().notEmpty().withMessage('Project title is required').isLength({ max: 150 }),
  body('description').optional().trim().isLength({ max: 1000 }),
  body('room').optional().isMongoId().withMessage('Invalid room ID'),
  body('status')
    .optional()
    .isIn(['draft', 'in_progress', 'completed'])
    .withMessage('Invalid status value'),
];

// POST   /api/projects
router.post('/', createRules, validate, projectController.createProject);

// GET    /api/projects
router.get('/', projectController.getMyProjects);

// GET    /api/projects/:id
router.get('/:id', idRule, validate, projectController.getProjectById);

// PUT    /api/projects/:id
router.put('/:id', idRule, createRules, validate, projectController.updateProject);

// DELETE /api/projects/:id
router.delete('/:id', idRule, validate, projectController.deleteProject);

module.exports = router;
