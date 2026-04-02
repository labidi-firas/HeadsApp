const express = require('express');
const router = express.Router();
const eventController = require('../controllers/eventController');
const eventRegistrationController = require('../controllers/eventRegistrationController');
const { verifyToken, authenticate, requireVerified, optionalAuthenticate } = require('../middleware/auth');
const { authorizeRoles, isAdmin } = require('../middleware/roleCheck');

/**
 * Event CRUD Routes
 */

// Public routes - Get events (for landing page, etc.)
router.get('/', eventController.getAllEvents);
router.get('/stats', eventController.getEventStats);

/**
 * Event Registration Routes (must come before /:id to avoid conflicts)
 */

// Public routes
router.get('/my-registrations', eventRegistrationController.getMyRegistrations);
router.put('/registrations/:id', eventRegistrationController.updateRegistration);
router.post('/:eventId/register', optionalAuthenticate, eventRegistrationController.registerForEvent);

// Protected routes (require authentication)
router.get('/:eventId/registrations', verifyToken, authorizeRoles(['ADMIN', 'LABORATORY']), eventRegistrationController.getEventRegistrations);

// Event by ID (must come after specific routes)
router.get('/:id', eventController.getEventById);

// Protected routes - Admin only for CRUD (using new authorizeRoles pattern)
router.post('/', verifyToken, authorizeRoles(['ADMIN']), eventController.createEvent);
router.put('/:id', verifyToken, authorizeRoles(['ADMIN']), eventController.updateEvent);
router.delete('/:id', verifyToken, authorizeRoles(['ADMIN']), eventController.deleteEvent);
router.post('/update-statuses', verifyToken, authorizeRoles(['ADMIN']), eventController.updateEventStatuses);

module.exports = router;
