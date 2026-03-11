const express = require('express');
const router = express.Router();
const laboratoryController = require('../controllers/laboratoryController');
const { verifyToken } = require('../middleware/auth');
const { authorizeRoles } = require('../middleware/roleCheck');

/**
 * Laboratory Routes
 */

// Public endpoint - Get public laboratories (no auth required)
router.get('/public', laboratoryController.getPublicLaboratories);

// Get all laboratories (admin only)
router.get('/', verifyToken, authorizeRoles(['ADMIN']), laboratoryController.getAllLaboratories);

// Get user statistics for laboratory (laboratory owner or admin) - MUST be before /:id route
router.get('/:laboratoireId/user-statistics', verifyToken, authorizeRoles(['LABORATORY', 'ADMIN']), laboratoryController.getUserStatistics);

// Get laboratory by ID (authenticated users)
router.get('/:id', verifyToken, laboratoryController.getLaboratoryById);

// Update laboratory (laboratory owner or admin)
router.put('/:id', verifyToken, laboratoryController.updateLaboratory);

module.exports = router;
