const express = require('express');
const router = express.Router();
const sponsorshipController = require('../controllers/sponsorshipController');
const { verifyToken } = require('../middleware/auth');
const { authorizeRoles, isLaboratoryOrAdmin } = require('../middleware/roleCheck');

/**
 * @route   GET /api/sponsorships/laboratory/:laboratoryId/pending
 * @desc    Get pending sponsorship requests for a laboratory
 * @access  Private (Laboratory or Admin role)
 */
router.get(
  '/laboratory/:laboratoryId/pending',
  verifyToken,
  authorizeRoles(['LABORATORY', 'ADMIN']),
  sponsorshipController.getPendingSponsorships
);

/**
 * @route   GET /api/sponsorships/laboratory/:laboratoryId
 * @desc    Get all sponsorship requests for a laboratory
 * @access  Private (Laboratory or Admin role)
 */
router.get(
  '/laboratory/:laboratoryId',
  verifyToken,
  authorizeRoles(['LABORATORY', 'ADMIN']),
  sponsorshipController.getAllSponsorshipsByLab
);

/**
 * @route   GET /api/sponsorships/laboratory/:laboratoryId/stats
 * @desc    Get sponsorship statistics for a laboratory
 * @access  Private (Laboratory or Admin role)
 */
router.get(
  '/laboratory/:laboratoryId/stats',
  verifyToken,
  authorizeRoles(['LABORATORY', 'ADMIN']),
  sponsorshipController.getSponsorshipStats
);

/**
 * @route   PUT /api/sponsorships/:registrationId/approve
 * @desc    Approve a sponsorship request
 * @access  Private (Laboratory or Admin role)
 */
router.put(
  '/:registrationId/approve',
  verifyToken,
  authorizeRoles(['LABORATORY', 'ADMIN']),
  sponsorshipController.approveSponorship
);

/**
 * @route   PUT /api/sponsorships/:registrationId/reject
 * @desc    Reject a sponsorship request
 * @access  Private (Laboratory or Admin role)
 */
router.put(
  '/:registrationId/reject',
  verifyToken,
  authorizeRoles(['LABORATORY', 'ADMIN']),
  sponsorshipController.rejectSponorship
);

module.exports = router;
