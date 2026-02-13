const express = require('express');
const router = express.Router();
const eventRegistrationController = require('../controllers/eventRegistrationController');
const { authenticate } = require('../middleware/auth');

/**
 * Event Registration Routes
 */

// Public routes
router.post('/:eventId/register', eventRegistrationController.registerForEvent);
router.get('/my-registrations', eventRegistrationController.getMyRegistrations);

// Protected routes (require authentication)
router.get('/:eventId/registrations', authenticate, eventRegistrationController.getEventRegistrations);

module.exports = router;
