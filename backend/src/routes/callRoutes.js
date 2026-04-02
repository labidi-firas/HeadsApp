const express = require('express');
const router  = express.Router();

const {
  handleVoice,
  handleGather,
  handleStatus,
  getCallLogs,
  triggerRemindersForEvent,
} = require('../controllers/callController');

const { authenticate, isAdmin } = require('../middleware/auth');

// ── Twilio webhooks (called by Twilio, no JWT) ────────────────────────────────
router.get('/voice',   handleVoice);    // Initial TwiML — identity question
router.post('/gather', handleGather);   // After each speech input
router.post('/status', handleStatus);   // Call status updates

// ── Admin endpoints (JWT protected) ──────────────────────────────────────────
router.get('/logs',               authenticate, isAdmin, getCallLogs);
router.post('/trigger/:eventId',  authenticate, isAdmin, triggerRemindersForEvent);

module.exports = router;
