const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

/**
 * Get laboratory by ID
 */
exports.getLaboratoryById = async (req, res) => {
  try {
    const { id } = req.params;

    const laboratory = await prisma.laboratoire.findUnique({
      where: { id },
      include: {
        prisesEnCharge: {
          take: 10,
          orderBy: { dateCreation: 'desc' },
        },
      },
    });

    if (!laboratory) {
      return res.status(404).json({
        success: false,
        message: 'Laboratoire non trouvé',
      });
    }

    res.json({
      success: true,
      data: laboratory,
    });
  } catch (error) {
    console.error('Error fetching laboratory:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du laboratoire',
      error: error.message,
    });
  }
};

/**
 * Update laboratory
 */
exports.updateLaboratory = async (req, res) => {
  try {
    const { id } = req.params;
    const { nomLaboratoire, contactEmail, telephone, adresse } = req.body;

    // Check if laboratory exists
    const existingLab = await prisma.laboratoire.findUnique({
      where: { id },
    });

    if (!existingLab) {
      return res.status(404).json({
        success: false,
        message: 'Laboratoire non trouvé',
      });
    }

    // Check if user owns this laboratory or is an admin
    if (req.user.role !== 'ADMIN' && existingLab.userId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Non autorisé à modifier ce laboratoire',
      });
    }

    // Prepare update data
    const updateData = {};
    if (nomLaboratoire !== undefined) updateData.nomLaboratoire = nomLaboratoire;
    if (contactEmail !== undefined) updateData.contactEmail = contactEmail;
    if (telephone !== undefined) updateData.telephone = telephone;
    if (adresse !== undefined) updateData.adresse = adresse;

    // Update laboratory
    const updatedLab = await prisma.laboratoire.update({
      where: { id },
      data: updateData,
    });

    res.json({
      success: true,
      message: 'Laboratoire mis à jour avec succès',
      data: updatedLab,
    });
  } catch (error) {
    console.error('Error updating laboratory:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour du laboratoire',
      error: error.message,
    });
  }
};

/**
 * Get all laboratories
 */
exports.getAllLaboratories = async (req, res) => {
  try {
    const { search, limit = 50, skip = 0 } = req.query;

    const where = {};
    if (search) {
      where.OR = [
        { nomLaboratoire: { contains: search, mode: 'insensitive' } },
        { contactEmail: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [laboratories, total] = await Promise.all([
      prisma.laboratoire.findMany({
        where,
        take: parseInt(limit),
        skip: parseInt(skip),
        orderBy: { dateCreation: 'desc' },
        include: {
          _count: {
            select: { prisesEnCharge: true },
          },
        },
      }),
      prisma.laboratoire.count({ where }),
    ]);

    res.json({
      success: true,
      data: {
        laboratories,
        pagination: {
          total,
          limit: parseInt(limit),
          skip: parseInt(skip),
          hasMore: parseInt(skip) + laboratories.length < total,
        },
      },
    });
  } catch (error) {
    console.error('Error fetching laboratories:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des laboratoires',
      error: error.message,
    });
  }
};

/**
 * Get public laboratories (for registration)
 */
exports.getPublicLaboratories = async (req, res) => {
  try {
    const laboratories = await prisma.laboratoire.findMany({
      orderBy: { nomLaboratoire: 'asc' },
      select: {
        id: true,
        nomLaboratoire: true,
        contactEmail: true,
      },
    });

    res.json({
      success: true,
      data: laboratories,
    });
  } catch (error) {
    console.error('Error fetching public laboratories:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des laboratoires',
      error: error.message,
    });
  }
};
