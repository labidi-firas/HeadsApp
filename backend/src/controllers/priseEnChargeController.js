const prisma = require('../config/database');

/**
 * Create a new manual sponsorship declaration (PriseEnCharge)
 */
exports.createPriseEnCharge = async (req, res) => {
  try {
    const {
      nom,
      prenom,
      dateNaissance,
      carteIdentite,
      email,
      specialite,
      eventId,
      laboratoireId,
    } = req.body;

    console.log('📝 [PriseEnCharge] Creating new manual declaration');

    // Verify the event exists
    const event = await prisma.event.findUnique({
      where: { id: eventId },
    });

    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found',
      });
    }

    // Verify the laboratoire exists
    const laboratoire = await prisma.laboratoire.findUnique({
      where: { id: laboratoireId },
    });

    if (!laboratoire) {
      return res.status(404).json({
        success: false,
        message: 'Laboratoire not found',
      });
    }

    // Create the PriseEnCharge
    const priseEnCharge = await prisma.priseEnCharge.create({
      data: {
        nom,
        prenom,
        dateNaissance: dateNaissance ? new Date(dateNaissance) : null,
        carteIdentite: carteIdentite || null,
        email: email || null,
        specialite: specialite || null,
        source: 'manuel',
        statut: 'en_attente',
        laboratoireId,
        eventId,
        dateCreation: new Date(),
      },
      include: {
        event: {
          select: {
            nom: true,
            dateDebut: true,
            dateFin: true,
            location: true,
          },
        },
        laboratoire: {
          select: {
            nomLaboratoire: true,
            contactEmail: true,
          },
        },
      },
    });

    console.log('✅ [PriseEnCharge] Created successfully:', priseEnCharge.id);

    res.status(201).json({
      success: true,
      message: 'Prise en charge créée avec succès',
      data: priseEnCharge,
    });
  } catch (error) {
    console.error('❌ [PriseEnCharge] Error creating:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create prise en charge',
      error: error.message,
    });
  }
};

/**
 * Get all prises en charge for a laboratoire
 */
exports.getPrisesEnChargeByLab = async (req, res) => {
  try {
    const { laboratoireId } = req.params;
    const { eventId, statut } = req.query;

    console.log('🔍 [PriseEnCharge] Fetching for lab:', laboratoireId);

    const whereClause = {
      laboratoireId,
    };

    if (eventId) {
      whereClause.eventId = eventId;
    }

    if (statut) {
      whereClause.statut = statut;
    }

    const prisesEnCharge = await prisma.priseEnCharge.findMany({
      where: whereClause,
      include: {
        event: {
          select: {
            nom: true,
            dateDebut: true,
            dateFin: true,
            location: true,
          },
        },
        correspondances: {
          include: {
            participantOfficiel: true,
          },
        },
      },
      orderBy: {
        dateCreation: 'desc',
      },
    });

    console.log(`✅ [PriseEnCharge] Found ${prisesEnCharge.length} declarations`);

    res.status(200).json({
      success: true,
      data: prisesEnCharge,
      count: prisesEnCharge.length,
    });
  } catch (error) {
    console.error('❌ [PriseEnCharge] Error fetching:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch prises en charge',
      error: error.message,
    });
  }
};

/**
 * Get a single prise en charge by ID
 */
exports.getPriseEnChargeById = async (req, res) => {
  try {
    const { id } = req.params;

    const priseEnCharge = await prisma.priseEnCharge.findUnique({
      where: { id },
      include: {
        event: true,
        laboratoire: true,
        correspondances: {
          include: {
            participantOfficiel: true,
          },
        },
      },
    });

    if (!priseEnCharge) {
      return res.status(404).json({
        success: false,
        message: 'Prise en charge not found',
      });
    }

    res.status(200).json({
      success: true,
      data: priseEnCharge,
    });
  } catch (error) {
    console.error('❌ [PriseEnCharge] Error fetching by ID:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch prise en charge',
      error: error.message,
    });
  }
};

/**
 * Update a prise en charge
 */
exports.updatePriseEnCharge = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      nom,
      prenom,
      dateNaissance,
      carteIdentite,
      email,
      specialite,
      statut,
    } = req.body;

    console.log('📝 [PriseEnCharge] Updating:', id);

    const priseEnCharge = await prisma.priseEnCharge.findUnique({
      where: { id },
    });

    if (!priseEnCharge) {
      return res.status(404).json({
        success: false,
        message: 'Prise en charge not found',
      });
    }

    const updateData = {};
    if (nom !== undefined) updateData.nom = nom;
    if (prenom !== undefined) updateData.prenom = prenom;
    if (dateNaissance !== undefined)
      updateData.dateNaissance = dateNaissance ? new Date(dateNaissance) : null;
    if (carteIdentite !== undefined) updateData.carteIdentite = carteIdentite;
    if (email !== undefined) updateData.email = email;
    if (specialite !== undefined) updateData.specialite = specialite;
    if (statut !== undefined) updateData.statut = statut;

    const updated = await prisma.priseEnCharge.update({
      where: { id },
      data: updateData,
      include: {
        event: true,
        laboratoire: true,
      },
    });

    console.log('✅ [PriseEnCharge] Updated successfully');

    res.status(200).json({
      success: true,
      message: 'Prise en charge mise à jour avec succès',
      data: updated,
    });
  } catch (error) {
    console.error('❌ [PriseEnCharge] Error updating:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update prise en charge',
      error: error.message,
    });
  }
};

/**
 * Delete a prise en charge
 */
exports.deletePriseEnCharge = async (req, res) => {
  try {
    const { id } = req.params;

    const priseEnCharge = await prisma.priseEnCharge.findUnique({
      where: { id },
    });

    if (!priseEnCharge) {
      return res.status(404).json({
        success: false,
        message: 'Prise en charge not found',
      });
    }

    await prisma.priseEnCharge.delete({
      where: { id },
    });

    console.log('✅ [PriseEnCharge] Deleted successfully:', id);

    res.status(200).json({
      success: true,
      message: 'Prise en charge supprimée avec succès',
    });
  } catch (error) {
    console.error('❌ [PriseEnCharge] Error deleting:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete prise en charge',
      error: error.message,
    });
  }
};

/**
 * Bulk delete multiple prises en charge
 */
exports.bulkDeletePrisesEnCharge = async (req, res) => {
  try {
    const { ids } = req.body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide an array of IDs to delete',
      });
    }

    console.log('🗑️ [PriseEnCharge] Bulk deleting:', ids.length, 'records');

    // Delete all records with the given IDs
    const result = await prisma.priseEnCharge.deleteMany({
      where: {
        id: { in: ids },
      },
    });

    console.log('✅ [PriseEnCharge] Bulk deleted successfully:', result.count);

    res.status(200).json({
      success: true,
      message: `${result.count} declaration(s) deleted successfully`,
      data: {
        deletedCount: result.count,
      },
    });
  } catch (error) {
    console.error('❌ [PriseEnCharge] Error bulk deleting:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete prises en charge',
      error: error.message,
    });
  }
};

/**
 * Get statistics for prises en charge
 */
exports.getPriseEnChargeStats = async (req, res) => {
  try {
    const { laboratoireId } = req.params;

    const [total, enAttente, valide, rejete] = await Promise.all([
      prisma.priseEnCharge.count({ where: { laboratoireId } }),
      prisma.priseEnCharge.count({
        where: { laboratoireId, statut: 'en_attente' },
      }),
      prisma.priseEnCharge.count({
        where: { laboratoireId, statut: 'valide' },
      }),
      prisma.priseEnCharge.count({
        where: { laboratoireId, statut: 'rejete' },
      }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        total,
        enAttente,
        valide,
        rejete,
      },
    });
  } catch (error) {
    console.error('❌ [PriseEnCharge] Error fetching stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch statistics',
      error: error.message,
    });
  }
};

/**
 * Import multiple participants from CSV/Excel
 */
exports.importParticipants = async (req, res) => {
  try {
    const { participants } = req.body;

    console.log(`📤 [PriseEnCharge] Importing ${participants.length} participants`);

    if (!participants || !Array.isArray(participants) || participants.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No participants data provided',
      });
    }

    // Validate required fields for all participants
    const errors = [];
    participants.forEach((participant, index) => {
      const { nom, prenom, email, specialite, eventId, laboratoireId } = participant;
      
      if (!nom || !prenom || !email || !specialite) {
        errors.push(`Participant ${index + 1}: Missing required fields`);
      }
      
      if (!eventId) {
        errors.push(`Participant ${index + 1}: Missing eventId`);
      }
      
      if (!laboratoireId) {
        errors.push(`Participant ${index + 1}: Missing laboratoireId`);
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (email && !emailRegex.test(email)) {
        errors.push(`Participant ${index + 1}: Invalid email format`);
      }
    });

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors,
      });
    }

    // Verify all events and laboratories exist
    const eventIds = [...new Set(participants.map(p => p.eventId))];
    const laboratoireIds = [...new Set(participants.map(p => p.laboratoireId))];

    const events = await prisma.event.findMany({
      where: { id: { in: eventIds } },
    });

    const laboratoires = await prisma.laboratoire.findMany({
      where: { id: { in: laboratoireIds } },
    });

    if (events.length !== eventIds.length) {
      return res.status(404).json({
        success: false,
        message: 'One or more events not found',
      });
    }

    if (laboratoires.length !== laboratoireIds.length) {
      return res.status(404).json({
        success: false,
        message: 'One or more laboratories not found',
      });
    }

    // Create all PriseEnCharge records
    const created = [];
    const failed = [];

    for (const participant of participants) {
      try {
        const priseEnCharge = await prisma.priseEnCharge.create({
          data: {
            nom: participant.nom,
            prenom: participant.prenom,
            email: participant.email,
            specialite: participant.specialite,
            eventId: participant.eventId,
            laboratoireId: participant.laboratoireId,
            source: 'import',
            statut: 'en_attente',
          },
        });
        created.push(priseEnCharge);
      } catch (error) {
        console.error(`❌ Failed to create participant: ${participant.nom} ${participant.prenom}`, error);
        failed.push({
          nom: participant.nom,
          prenom: participant.prenom,
          error: error.message,
        });
      }
    }

    console.log(`✅ [PriseEnCharge] Import complete: ${created.length} created, ${failed.length} failed`);

    res.status(201).json({
      success: true,
      message: `Successfully imported ${created.length} participants`,
      data: {
        created: created.length,
        failed: failed.length,
        failedDetails: failed,
      },
    });
  } catch (error) {
    console.error('❌ [PriseEnCharge] Error importing participants:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to import participants',
      error: error.message,
    });
  }
};
