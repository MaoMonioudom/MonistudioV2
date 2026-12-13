const express = require('express');
const router = express.Router();
const {
  getProjects,
  getProject,
  getAdminProjects,
  getAdminProject,
  uploadProjectImage,
  discardProjectImages,
  createProject,
  updateProject,
  deleteProject,
} = require('../controllers/projectController');
const { upload } = require('../config/cloudinary');
const { protect } = require('../middleware/authMiddleware');

// Turn upload failures into a readable message instead of an HTML error page
const uploadImage = (req, res, next) =>
  upload.single('image')(req, res, (error) =>
    error ? res.status(400).json({ message: error.message || 'Image upload failed' }) : next()
  );

// Admin routes (protected). The /admin ones must stay above /:id.
router.get('/admin', protect, getAdminProjects);
router.get('/admin/:id', protect, getAdminProject);
router.post('/upload', protect, uploadImage, uploadProjectImage);
router.post('/upload/discard', protect, discardProjectImages);
router.post('/', protect, createProject);
router.put('/:id', protect, updateProject);
router.delete('/:id', protect, deleteProject);

// Public routes
router.get('/', getProjects);
router.get('/:id', getProject);

module.exports = router;
