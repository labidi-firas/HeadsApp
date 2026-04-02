const prisma = require('../config/database');
const { 
  sendSponsorshipApprovedEmail, 
  sendSponsorshipRejectedEmail 
} = require('../config/email');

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
            prix: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    console.log(`[SponsorshipController] Found ${sponsorships.length} pending sponsorships`);

    res.status(200).json({
      success: true,
      data: sponsorships,
      count: sponsorships.length,
    });
  } catch (error) {
    console.error(' [SponsorshipController] Error fetching sponsorships:', error);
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

    console.log(' [SponsorshipController] Fetching all sponsorships for lab:', laboratoryId);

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
            prix: true,
          },
        },
      },
      orderBy: {
        sponsorshipDate: 'desc',
      },
    });

    console.log(` [SponsorshipController] Found ${sponsorships.length} total sponsorships`);

    res.status(200).json({
      success: true,
      data: sponsorships,
    });
  } catch (error) {
    console.error(' [SponsorshipController] Error fetching all sponsorships:', error);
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
    const { note, sponsorshipAmount } = req.body;

    console.log(' [SponsorshipController] Approving sponsorship:', registrationId);

    // Check if registration exists
    const registration = await prisma.eventRegistration.findUnique({
      where: { id: registrationId },
      include: {
        event: {
          select: {
            nom: true,
            dateDebut: true,
            location: true,
            prix: true,
          },
        },
      },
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
        sponsorshipAmount: sponsorshipAmount != null ? parseFloat(sponsorshipAmount) : null,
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

    console.log(' [SponsorshipController] Sponsorship approved successfully');

    // Send email notification to participant
    try {
      // Fetch laboratory info
      const laboratory = await prisma.laboratoire.findUnique({
        where: { id: registration.requestedLaboratoryId },
        select: { nomLaboratoire: true },
      });

      const eventDate = new Date(registration.event.dateDebut).toLocaleDateString('fr-FR', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });

      await sendSponsorshipApprovedEmail(
        registration.email,
        registration.nom && registration.prenom
          ? `${registration.prenom} ${registration.nom}`
          : registration.email,
        registration.event.nom,
        eventDate,
        registration.event.location,
        laboratory?.nomLaboratoire || 'Laboratoire',
        note,
        sponsorshipAmount != null ? parseFloat(sponsorshipAmount) : null
      );
      
      console.log('✅ [SponsorshipController] Approval email sent to:', registration.email);
    } catch (emailError) {
      console.error('⚠️ [SponsorshipController] Failed to send approval email:', emailError.message);
      // Don't fail the request if email fails
    }

    res.status(200).json({
      success: true,
      message: 'Sponsorship approved successfully',
      data: updatedRegistration,
    });
  } catch (error) {
    console.error(' [SponsorshipController] Error approving sponsorship:', error);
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

    console.log(' [SponsorshipController] Rejecting sponsorship:', registrationId);

    // Check if registration exists
    const registration = await prisma.eventRegistration.findUnique({
      where: { id: registrationId },
      include: {
        event: {
          select: {
            nom: true,
            dateDebut: true,
            location: true,
            prix: true,
          },
        },
      },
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

    // Send email notification to participant
    try {
      // Fetch laboratory info
      const laboratory = await prisma.laboratoire.findUnique({
        where: { id: registration.requestedLaboratoryId },
        select: { nomLaboratoire: true },
      });

      const eventDate = new Date(registration.event.dateDebut).toLocaleDateString('fr-FR', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });

      await sendSponsorshipRejectedEmail(
        registration.email,
        registration.nom && registration.prenom 
          ? `${registration.prenom} ${registration.nom}`
          : registration.email,
        registration.event.nom,
        eventDate,
        registration.event.location,
        laboratory?.nomLaboratoire || 'Laboratoire',
        note
      );
      
      console.log('✅ [SponsorshipController] Rejection email sent to:', registration.email);
    } catch (emailError) {
      console.error('⚠️ [SponsorshipController] Failed to send rejection email:', emailError.message);
      // Don't fail the request if email fails
    }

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
