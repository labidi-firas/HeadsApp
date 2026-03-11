const express = require('express');
const router = express.Router();
const priseEnChargeController = require('../controllers/priseEnChargeController');
const { verifyToken } = require('../middleware/auth');
const { authorizeRoles } = require('../middleware/roleCheck');

/**
 * @route   POST /api/prises-en-charge
 * @desc    Create a new manual prise en charge declaration
 * @access  Private (Laboratory or Admin)
 */
router.post(
  '/',
  verifyToken,
  authorizeRoles(['LABORATORY', 'ADMIN']),
  priseEnChargeController.createPriseEnCharge
);

/**
 * @route   GET /api/prises-en-charge/laboratory/:laboratoireId
 * @desc    Get all prises en charge for a laboratory
 * @access  Private (Laboratory or Admin)
 */
router.get(
  '/laboratory/:laboratoireId',
  verifyToken,
  authorizeRoles(['LABORATORY', 'ADMIN']),
  priseEnChargeController.getPrisesEnChargeByLab
);

/**
 * @route   GET /api/prises-en-charge/laboratory/:laboratoireId/stats
 * @desc    Get statistics for a laboratory's prises en charge
 * @access  Private (Laboratory or Admin)
 */
router.get(
  '/laboratory/:laboratoireId/stats',
  verifyToken,
  authorizeRoles(['LABORATORY', 'ADMIN']),
  priseEnChargeController.getPriseEnChargeStats
);

/**
 * @route   POST /api/prises-en-charge/import
 * @desc    Import multiple participants from CSV/Excel
 * @access  Private (Laboratory or Admin)
 */
router.post(
  '/import',
  verifyToken,
  authorizeRoles(['LABORATORY', 'ADMIN']),
  priseEnChargeController.importParticipants
);

/**
 * @route   GET /api/prises-en-charge/duplicates
 * @desc    Detect duplicates for an event and laboratory
 * @access  Private (Laboratory or Admin)
 */
router.get(
  '/duplicates',
  verifyToken,
  authorizeRoles(['LABORATORY', 'ADMIN']),
  priseEnChargeController.detectDuplicates
);

/**
 * @route   POST /api/prises-en-charge/bulk-delete
 * @desc    Bulk delete multiple prises en charge
 * @access  Private (Laboratory or Admin)
 */
router.post(
  '/bulk-delete',
  verifyToken,
  authorizeRoles(['LABORATORY', 'ADMIN']),
  priseEnChargeController.bulkDeletePrisesEnCharge
);

/**
 * @route   GET /api/prises-en-charge/:id
 * @desc    Get a single prise en charge by ID
 * @access  Private (Laboratory or Admin)
 */
router.get(
  '/:id',
  verifyToken,
  authorizeRoles(['LABORATORY', 'ADMIN']),
  priseEnChargeController.getPriseEnChargeById
);

/**
 * @route   PUT /api/prises-en-charge/:id
 * @desc    Update a prise en charge
 * @access  Private (Laboratory or Admin)
 */
router.put(
  '/:id',
  verifyToken,
  authorizeRoles(['LABORATORY', 'ADMIN']),
  priseEnChargeController.updatePriseEnCharge
);

/**
 * @route   DELETE /api/prises-en-charge/:id
 * @desc    Delete a prise en charge
 * @access  Private (Laboratory or Admin)
 */
router.delete(
  '/:id',
  verifyToken,
  authorizeRoles(['LABORATORY', 'ADMIN']),
  priseEnChargeController.deletePriseEnCharge
);

module.exports = router;
