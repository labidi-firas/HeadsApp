const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const { normalizeName, normalizeEmail, normalizePhone } = require('../utils/dataCleanup');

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

    // Prepare update data with normalization
    const updateData = {};
    if (nomLaboratoire !== undefined) updateData.nomLaboratoire = normalizeName(nomLaboratoire);
    if (contactEmail !== undefined) updateData.contactEmail = normalizeEmail(contactEmail);
    if (telephone !== undefined) updateData.telephone = normalizePhone(telephone);
    if (adresse !== undefined) updateData.adresse = adresse.trim();

    console.log('🔄 [LaboratoryController] Normalized data:', updateData);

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
    // 1) Labs that have a Laboratoire entity
    const withEntity = await prisma.laboratoire.findMany({
      orderBy: { nomLaboratoire: 'asc' },
      select: { id: true, nomLaboratoire: true, contactEmail: true, userId: true },
    });

    const linkedUserIds = new Set(withEntity.map(l => l.userId));

    // 2) ACTIVE LABORATORY users without a Laboratoire entity — use their nom as display name
    const withoutEntity = await prisma.user.findMany({
      where: {
        role: 'LABORATORY',
        statut: 'ACTIVE',
        id: { notIn: [...linkedUserIds] },
      },
      select: { id: true, nom: true, email: true },
      orderBy: { nom: 'asc' },
    });

    const data = [
      ...withEntity.map(l => ({ id: l.id, nomLaboratoire: l.nomLaboratoire, contactEmail: l.contactEmail })),
      ...withoutEntity.map(u => ({ id: u.id, nomLaboratoire: u.nom, contactEmail: u.email })),
    ].sort((a, b) => a.nomLaboratoire.localeCompare(b.nomLaboratoire));

    res.json({ success: true, data });
  } catch (error) {
    console.error('Error fetching public laboratories:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des laboratoires',
      error: error.message,
    });
  }
};

/**
 * Get user statistics for a laboratory
 * Shows how many users are registered with this lab and their event counts
 */
exports.getUserStatistics = async (req, res) => {
  try {
    const { laboratoireId } = req.params;

    console.log(' [Laboratory] Getting user statistics for:', laboratoireId);

    // Get all sponsorship declarations (PriseEnCharge) for this laboratory
    const sponsorships = await prisma.priseEnCharge.findMany({
      where: { 
        laboratoireId,
        statut: {
          in: [
            'en_attente',
            'accepte',
            'valide',
            'EN_ATTENTE',
            'ACCEPTE',
            'VALIDE',
            'pending',
            'approved',
            'PENDING',
            'APPROVED',
          ],
        },
      },
      select: {
        email: true,
        nom: true,
        prenom: true,
        eventId: true,
        statut: true,
      },
    });

    // Get all event registration requests for this laboratory
    const registrationRequests = await prisma.eventRegistration.findMany({
      where: { 
        requestedLaboratoryId: laboratoireId 
      },
      select: {
        email: true,
        nom: true,
        prenom: true,
        eventId: true,
        sponsorshipStatus: true,
        userId: true,
      },
    });

    // Combine and group by user (email)
    const userMap = new Map();

    // Process sponsorships
    sponsorships.forEach(sponsorship => {
      const email = sponsorship.email.toLowerCase();
      if (!userMap.has(email)) {
        userMap.set(email, {
          email: sponsorship.email,
          nom: sponsorship.nom,
          prenom: sponsorship.prenom,
          eventIds: new Set(),
          sponsorshipCount: 0,
          pendingCount: 0,
          approvedCount: 0,
        });
      }
      const user = userMap.get(email);
      const normalizedStatus = (sponsorship.statut || '').toLowerCase();
      user.eventIds.add(sponsorship.eventId);
      user.sponsorshipCount++;
      if (normalizedStatus === 'en_attente' || normalizedStatus === 'pending') user.pendingCount++;
      if (normalizedStatus === 'accepte' || normalizedStatus === 'valide' || normalizedStatus === 'approved') user.approvedCount++;
    });

    // Process registration requests
    registrationRequests.forEach(request => {
      const email = request.email.toLowerCase();
      if (!userMap.has(email)) {
        userMap.set(email, {
          email: request.email,
          nom: request.nom,
          prenom: request.prenom,
          eventIds: new Set(),
          sponsorshipCount: 0,
          pendingCount: 0,
          approvedCount: 0,
          requestCount: 0,
        });
      }
      const user = userMap.get(email);
      const normalizedSponsorshipStatus = (request.sponsorshipStatus || '').toLowerCase();
      user.eventIds.add(request.eventId);
      user.requestCount = (user.requestCount || 0) + 1;
      if (normalizedSponsorshipStatus === 'pending') user.pendingCount++;
      if (normalizedSponsorshipStatus === 'approved') user.approvedCount++;
    });

    // Convert map to array and add event count
    const users = Array.from(userMap.values()).map(user => ({
      ...user,
      eventCount: user.eventIds.size,
      eventIds: Array.from(user.eventIds),
    }));

    // Sort by event count (descending)
    users.sort((a, b) => b.eventCount - a.eventCount);

    // Calculate summary statistics
    const stats = {
      totalUsers: users.length,
      totalEvents: new Set(sponsorships.map(s => s.eventId).concat(registrationRequests.map(r => r.eventId))).size,
      totalSponsorships: sponsorships.length,
      totalRequests: registrationRequests.length,
      averageEventsPerUser: users.length > 0 ? (users.reduce((sum, u) => sum + u.eventCount, 0) / users.length).toFixed(1) : 0,
    };

    console.log(`✅ [Laboratory] Found ${users.length} users with ${stats.totalEvents} events`);

    res.json({
      success: true,
      data: {
        stats,
        users,
      },
    });
  } catch (error) {
    console.error('❌ [Laboratory] Error getting user statistics:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching user statistics',
      error: error.message,
    });
  }
};
