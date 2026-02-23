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
