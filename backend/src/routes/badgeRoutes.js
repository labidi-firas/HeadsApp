const express = require('express');
const router = express.Router();
const { authenticate, isAdmin, isLaboratory } = require('../middleware/auth');
const ctrl = require('../controllers/badgeController');

router.post('/generate/registration/:registrationId', authenticate, isLaboratory, ctrl.generateForRegistration);
router.post('/generate/sponsorship/:priseEnChargeId',  authenticate, isLaboratory, ctrl.generateForSponsorship);
router.get('/event/:eventId',  authenticate, ctrl.getByEvent);
router.get('/:id/download',    authenticate, ctrl.downloadBadge);
router.post('/:id/send-email', authenticate, ctrl.sendEmail);

module.exports = router;
