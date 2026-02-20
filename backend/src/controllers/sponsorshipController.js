const prisma = require('../config/database');

/**
 * Get pending sponsorship requests for a laboratory
 */
exports.getPendingSponsorships = async (req, res) => {
  try {
    const { laboratoryId } = req.params;

    console.log('🔍 [SponsorshipController] Fetching pending sponsorships for lab:', laboratoryId);

    const sponsorships = await prisma.eventRegistration.findMany({
      where: {
        requestedLaboratoryId: laboratoryId,
        sponsorshipStatus: 'pending',
      },
      include: {
        event: {
          select: {
            nom: true,
            dateDebut: true,
            location: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    console.log(`✅ [SponsorshipController] Found ${sponsorships.length} pending sponsorships`);

    res.status(200).json({
      success: true,
      data: sponsorships,
      count: sponsorships.length,
    });
  } catch (error) {
    console.error('❌ [SponsorshipController] Error fetching sponsorships:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch sponsorship requests',
      error: error.message,
    });
  }
};

/**
 * Get all sponsorship requests for a laboratory (all statuses)
 */
exports.getAllSponsorshipsByLab = async (req, res) => {
  try {
    const { laboratoryId } = req.params;

    console.log('🔍 [SponsorshipController] Fetching all sponsorships for lab:', laboratoryId);

    const sponsorships = await prisma.eventRegistration.findMany({
      where: {
        requestedLaboratoryId: laboratoryId,
        sponsorshipStatus: {
          in: ['pending', 'approved', 'rejected'],
        },
      },
      include: {
        event: {
          select: {
            nom: true,
            dateDebut: true,
            location: true,
          },
        },
      },
      orderBy: {
        sponsorshipDate: 'desc',
      },
    });

    console.log(`✅ [SponsorshipController] Found ${sponsorships.length} total sponsorships`);

    res.status(200).json({
      success: true,
      data: sponsorships,
    });
  } catch (error) {
    console.error('❌ [SponsorshipController] Error fetching all sponsorships:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch sponsorship history',
      error: error.message,
    });
  }
};

/**
 * Approve a sponsorship request
 */
exports.approveSponorship = async (req, res) => {
  try {
    const { registrationId } = req.params;
    const { note } = req.body;

    console.log('✅ [SponsorshipController] Approving sponsorship:', registrationId);

    // Check if registration exists
    const registration = await prisma.eventRegistration.findUnique({
      where: { id: registrationId },
    });

    if (!registration) {
      return res.status(404).json({
        success: false,
        message: 'Registration not found',
      });
    }

    if (registration.sponsorshipStatus !== 'pending') {
      return res.status(400).json({
        success: false,
        message: `Cannot approve: sponsorship is already ${registration.sponsorshipStatus}`,
      });
    }

    // Update sponsorship status
    const updatedRegistration = await prisma.eventRegistration.update({
      where: { id: registrationId },
      data: {
        sponsorshipStatus: 'approved',
        sponsorshipNote: note || null,
        sponsorshipDate: new Date(),
      },
      include: {
        event: {
          select: {
            nom: true,
            dateDebut: true,
          },
        },
      },
    });

    console.log('✅ [SponsorshipController] Sponsorship approved successfully');

    // TODO: Send email notification to participant

    res.status(200).json({
      success: true,
      message: 'Sponsorship approved successfully',
      data: updatedRegistration,
    });
  } catch (error) {
    console.error('❌ [SponsorshipController] Error approving sponsorship:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to approve sponsorship',
      error: error.message,
    });
  }
};

/**
 * Reject a sponsorship request
 */
exports.rejectSponorship = async (req, res) => {
  try {
    const { registrationId } = req.params;
    const { note } = req.body;

    console.log('❌ [SponsorshipController] Rejecting sponsorship:', registrationId);

    // Check if registration exists
    const registration = await prisma.eventRegistration.findUnique({
      where: { id: registrationId },
    });

    if (!registration) {
      return res.status(404).json({
        success: false,
        message: 'Registration not found',
      });
    }

    if (registration.sponsorshipStatus !== 'pending') {
      return res.status(400).json({
        success: false,
        message: `Cannot reject: sponsorship is already ${registration.sponsorshipStatus}`,
      });
    }

    // Update sponsorship status
    const updatedRegistration = await prisma.eventRegistration.update({
      where: { id: registrationId },
      data: {
        sponsorshipStatus: 'rejected',
        sponsorshipNote: note || null,
        sponsorshipDate: new Date(),
      },
      include: {
        event: {
          select: {
            nom: true,
            dateDebut: true,
          },
        },
      },
    });

    console.log('✅ [SponsorshipController] Sponsorship rejected successfully');

    // TODO: Send email notification to participant

    res.status(200).json({
      success: true,
      message: 'Sponsorship rejected',
      data: updatedRegistration,
    });
  } catch (error) {
    console.error('❌ [SponsorshipController] Error rejecting sponsorship:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to reject sponsorship',
      error: error.message,
    });
  }
};

/**
 * Get sponsorship statistics for a laboratory
 */
exports.getSponsorshipStats = async (req, res) => {
  try {
    const { laboratoryId } = req.params;

    console.log('📊 [SponsorshipController] Fetching stats for lab:', laboratoryId);

    const [pending, approved, rejected] = await Promise.all([
      prisma.eventRegistration.count({
        where: {
          requestedLaboratoryId: laboratoryId,
          sponsorshipStatus: 'pending',
        },
      }),
      prisma.eventRegistration.count({
        where: {
          requestedLaboratoryId: laboratoryId,
          sponsorshipStatus: 'approved',
        },
      }),
      prisma.eventRegistration.count({
        where: {
          requestedLaboratoryId: laboratoryId,
          sponsorshipStatus: 'rejected',
        },
      }),
    ]);

    const stats = {
      pending,
      approved,
      rejected,
      total: pending + approved + rejected,
    };

    console.log('✅ [SponsorshipController] Stats calculated:', stats);

    res.status(200).json({
      success: true,
      data: stats,
    });
  } catch (error) {
    console.error('❌ [SponsorshipController] Error fetching stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch sponsorship statistics',
      error: error.message,
    });
  }
};
