const express = require('express');
const router = express.Router();
const { authenticate, isAdmin } = require('../middleware/auth');
const ctrl = require('../controllers/certificateController');

// Public
router.get('/verify/:token', ctrl.verify);

// Participant
router.get('/my', authenticate, ctrl.getMyCertificates);

// Admin
router.get('/templates',                       authenticate, isAdmin, ctrl.listTemplates);
router.get('/event/:eventId',                  authenticate, isAdmin, ctrl.getByEvent);
router.post('/event/:eventId/generate',        authenticate, isAdmin, ctrl.generateBatch);
router.post('/event/:eventId/send-all',        authenticate, isAdmin, ctrl.sendBatchEmails);
router.post('/event/:eventId/anchor',          authenticate, isAdmin, ctrl.anchorToBlockchain);
router.get('/:id/download',                    authenticate, ctrl.download);
router.post('/:id/send-email',                 authenticate, isAdmin, ctrl.sendCertificateEmail);

module.exports = router;
