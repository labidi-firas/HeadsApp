const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { verifyToken } = require('../middleware/auth');
const { authorizeRoles } = require('../middleware/roleCheck');

/**
 * User Routes - Admin access required for most operations
 */

// Public endpoint - Get laboratories (no auth required)
router.get('/laboratories/public', userController.getPublicLaboratories);

// Team management — delegué creates/lists/removes supervisors for their lab
router.get('/team-members', verifyToken, authorizeRoles(['LABORATORY']), userController.getTeamMembers);
router.post('/team-member', verifyToken, authorizeRoles(['LABORATORY']), userController.createTeamMember);
router.delete('/team-member/:id', verifyToken, authorizeRoles(['LABORATORY']), userController.deleteTeamMember);

// Get user statistics
router.get('/stats', verifyToken, authorizeRoles(['ADMIN']), userController.getStats);

// External laboratory requests from participant registrations
router.get('/external-laboratory-requests', verifyToken, authorizeRoles(['ADMIN']), userController.getExternalLaboratoryRequests);
router.post('/external-laboratory-requests/:registrationId/create-lab', verifyToken, authorizeRoles(['ADMIN']), userController.createLaboratoryFromExternalRequest);

// Get all users with search and filters
router.get('/', verifyToken, authorizeRoles(['ADMIN']), userController.getAllUsers);

// Get user by ID
router.get('/:id', verifyToken, authorizeRoles(['ADMIN']), userController.getUserById);

// Create new user
router.post('/', verifyToken, authorizeRoles(['ADMIN']), userController.createUser);

// Update user
router.put('/:id', verifyToken, authorizeRoles(['ADMIN']), userController.updateUser);

// Delete user (soft delete)
router.delete('/:id', verifyToken, authorizeRoles(['ADMIN']), userController.deleteUser);

// Reset user password
router.post('/:id/reset-password', verifyToken, authorizeRoles(['ADMIN']), userController.resetPassword);

module.exports = router;
