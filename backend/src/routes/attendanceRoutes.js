const express = require('express');
const router = express.Router();
const { authenticate, isAdmin } = require('../middleware/auth');
const ctrl = require('../controllers/attendanceController');

router.post('/check-in',              authenticate, isAdmin, ctrl.checkIn);
router.get('/event/:eventId',         authenticate, isAdmin, ctrl.getByEvent);
router.get('/event/:eventId/stats',   authenticate, ctrl.getStats);

module.exports = router;
