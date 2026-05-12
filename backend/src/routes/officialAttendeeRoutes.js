const express = require('express');
const router = express.Router();
const { authenticate, isAdmin } = require('../middleware/auth');
const ctrl = require('../controllers/officialAttendeeController');

router.get('/event/:eventId',  authenticate, isAdmin, ctrl.getByEvent);
router.post('/event/:eventId', authenticate, isAdmin, ctrl.manualAdd);
router.delete('/:id',          authenticate, isAdmin, ctrl.remove);

module.exports = router;
