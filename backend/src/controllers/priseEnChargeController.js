const prisma = require('../config/database');
const { generateBadge } = require('../services/badgeService');
const { sendBadgeEmail } = require('../config/email');
const { runMatching } = require('../utils/matching');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const {
  normalizeName,
  normalizeEmail,
  normalizePhone,
  getChangeSummary,
  findDuplicates,
  checkDuplicate
} = require('../utils/dataCleanup');
const {
  detectEmailTypo, detectDateIssue, isLikelyFirstName,
  buildDatasetStats, detectNameAmbiguityAdvanced, nameDuplicateScore,
  levenshteinSimilarity, runPreflightChecks,
} = require('../utils/nameDetection');

/**
 * Validate prise en charge data
 */
function validatePriseEnChargeData(data) {
  const { nom, prenom, dateNaissance, carteIdentite, email, specialite } = data;
  const errors = [];

  // Last name validation
  if (!nom || !nom.trim()) {
    errors.push('Last name is required');
  } else if (nom.trim().length < 2) {
    errors.push('Last name must contain at least 2 characters');
  } else if (nom.trim().length > 50) {
    errors.push('Last name cannot exceed 50 characters');
  } else if (!/^[a-zA-ZÀ-ÿ\s\-']+$/.test(nom)) {
    errors.push('Last name can only contain letters, spaces, hyphens or apostrophes');
  }

  // First name validation
  if (!prenom || !prenom.trim()) {
    errors.push('First name is required');
  } else if (prenom.trim().length < 2) {
    errors.push('First name must contain at least 2 characters');
  } else if (prenom.trim().length > 50) {
    errors.push('First name cannot exceed 50 characters');
  } else if (!/^[a-zA-ZÀ-ÿ\s\-']+$/.test(prenom)) {
    errors.push('First name can only contain letters, spaces, hyphens or apostrophes');
  }

  // Date of birth validation
  if (!dateNaissance || !dateNaissance.trim()) {
    errors.push('Date of birth is required');
  } else if (!/^(0[1-9]|[12][0-9]|3[01])\/(0[1-9]|1[012])\/(19|20)\d{2}$/.test(dateNaissance)) {
    errors.push('Invalid date format (DD/MM/YYYY)');
  }

  // ID card validation
  if (!carteIdentite || !carteIdentite.trim()) {
    errors.push('ID card number is required');
  } else if (carteIdentite.trim().length < 5) {
    errors.push('ID card number must contain at least 5 characters');
  } else if (carteIdentite.trim().length > 20) {
    errors.push('ID card number cannot exceed 20 characters');
  }

  // Email validation
  if (!email || !email.trim()) {
    errors.push('Email is required');
  } else if (email.length > 100) {
    errors.push('Email cannot exceed 100 characters');
  } else {
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(email)) errors.push('Invalid email format');
    if (/\s/.test(email)) errors.push('Email cannot contain spaces');
  }

  // Specialty validation
  if (!specialite || !specialite.trim()) {
    errors.push('Medical specialty is required');
  } else if (specialite.trim().length < 3) {
    errors.push('Medical specialty must contain at least 3 characters');
  } else if (specialite.trim().length > 100) {
    errors.push('Medical specialty cannot exceed 100 characters');
  } else if (!/^[a-zA-ZÀ-ÿ\s\-,.'/()]+$/.test(specialite)) {
    errors.push('Medical specialty contains invalid characters');
  }

  return { isValid: errors.length === 0, errors };
}

/**
 * Parse DD/MM/YYYY date format to Date object
 */
function parseDateDDMMYYYY(dateString) {
  if (!dateString) return null;
  const parts = dateString.split('/');
  if (parts.length !== 3) return null;
  const day = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10) - 1; // Month is 0-indexed
  const year = parseInt(parts[2], 10);
  // Use UTC to avoid timezone offset shifting the date when calling toISOString()
  return new Date(Date.UTC(year, month, day));
}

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
      telephone,
      ville,
      codePostal,
      adresse,
      institution,
      fonction,
      notes,
      eventId,
      laboratoireId,
      force,
    } = req.body;

    console.log('📝 [PriseEnCharge] Creating new manual declaration');

    // Normalize data
    const normalizedData = {
      nom: normalizeName(nom),
      prenom: normalizeName(prenom),
      email: normalizeEmail(email),
      telephone: telephone ? normalizePhone(telephone) : null,
      specialite: specialite ? specialite.trim() : null,
      ville: ville ? ville.trim() : null,
      adresse: adresse ? adresse.trim() : null,
      institution: institution ? institution.trim() : null,
      fonction: fonction ? fonction.trim() : null,
    };

    console.log('🔄 [PriseEnCharge] Data normalized:', {
      nom: `"${nom}" → "${normalizedData.nom}"`,
      prenom: `"${prenom}" → "${normalizedData.email}"`,
      email: `"${email}" → "${normalizedData.email}"`,
    });

    // Get change summary
    const changes = getChangeSummary(req.body, normalizedData);

    // Validate input data (using normalized data)
    const validation = validatePriseEnChargeData({
      ...req.body,
      nom: normalizedData.nom,
      prenom: normalizedData.prenom,
      email: normalizedData.email,
    });
    if (!validation.isValid) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: validation.errors,
      });
    }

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

    // Check for duplicates in existing declarations
    console.log('🔍 [PriseEnCharge] Checking for duplicates...');
    const existingDeclarations = await prisma.priseEnCharge.findMany({
      where: {
        eventId,
        laboratoireId,
      },
      select: {
        id: true,
        nom: true,
        prenom: true,
        email: true,
        telephone: true,
        institution: true,
        specialite: true,
        statut: true,
        dateCreation: true,
      },
    });

    const duplicates = findDuplicates(existingDeclarations, {
      nom: normalizedData.nom,
      prenom: normalizedData.prenom,
      email: normalizedData.email,
      phone: normalizedData.telephone,
      institution: normalizedData.institution,
    });

    if (duplicates.length > 0 && !force) {
      console.log(`⚠️  [PriseEnCharge] Found ${duplicates.length} potential duplicate(s)`);
      return res.status(409).json({
        success: false,
        message: 'Potential duplicate(s) found',
        duplicates: duplicates.map(d => ({
          id: d.existingRegistration.id,
          nom: d.existingRegistration.nom,
          prenom: d.existingRegistration.prenom,
          email: d.existingRegistration.email,
          telephone: d.existingRegistration.telephone,
          statut: d.existingRegistration.statut,
          confidence: d.confidence,
          reasons: d.reasons,
          createdAt: d.existingRegistration.dateCreation,
        })),
        changes,
        normalizedData,
      });
    }

    console.log('✅ [PriseEnCharge] No duplicates found, proceeding with creation');

    // Create the PriseEnCharge
    const priseEnCharge = await prisma.priseEnCharge.create({
      data: {
        nom: normalizedData.nom,
        prenom: normalizedData.prenom,
        dateNaissance: dateNaissance ? parseDateDDMMYYYY(dateNaissance) : null,
        carteIdentite,
        email: normalizedData.email,
        specialite: normalizedData.specialite,
        telephone: normalizedData.telephone,
        ville: normalizedData.ville,
        codePostal: codePostal || null,
        adresse: normalizedData.adresse,
        institution: normalizedData.institution,
        fonction: normalizedData.fonction,
        notes: notes || null,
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
      message: 'Declaration created successfully',
      data: priseEnCharge,
      changes: changes.length > 0 ? changes : undefined,
      normalizedFields: changes.length > 0 ? {
        applied: changes.length,
        details: changes
      } : undefined,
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
            eventRegistration: true,
          },
        },
      },
      orderBy: {
        dateCreation: 'desc',
      },
    });

    // Format dates for frontend display
    const formattedPrisesEnCharge = prisesEnCharge.map(pec => ({
      ...pec,
      dateNaissance: pec.dateNaissance 
        ? new Date(pec.dateNaissance).toLocaleDateString('en-GB', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
          }).replace(/\//g, '/') // DD/MM/YYYY format
        : null,
    }));

    console.log(`✅ [PriseEnCharge] Found ${prisesEnCharge.length} declarations`);

    res.status(200).json({
      success: true,
      data: formattedPrisesEnCharge,
      count: formattedPrisesEnCharge.length,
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
            eventRegistration: true,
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
      telephone,
      ville,
      codePostal,
      adresse,
      institution,
      fonction,
      notes,
      statut,
    } = req.body;

    console.log('📝 [PriseEnCharge] Updating:', id);

    // If updating data fields, validate them
    if (nom || prenom || dateNaissance || carteIdentite || email || specialite) {
      const dataToValidate = {
        nom: nom || 'dummy', // Provide dummy values for fields not being updated
        prenom: prenom || 'dummy',
        dateNaissance: dateNaissance || '01/01/2000',
        carteIdentite: carteIdentite || 'dummy',
        email: email || 'dummy@email.com',
        specialite: specialite || 'dummy',
      };
      
      const validation = validatePriseEnChargeData(dataToValidate);
      if (!validation.isValid) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: validation.errors,
        });
      }
    }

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
      updateData.dateNaissance = dateNaissance ? parseDateDDMMYYYY(dateNaissance) : null;
    if (carteIdentite !== undefined) updateData.carteIdentite = carteIdentite;
    if (email !== undefined) updateData.email = email;
    if (specialite !== undefined) updateData.specialite = specialite;
    if (telephone !== undefined) updateData.telephone = telephone;
    if (ville !== undefined) updateData.ville = ville;
    if (codePostal !== undefined) updateData.codePostal = codePostal;
    if (adresse !== undefined) updateData.adresse = adresse;
    if (institution !== undefined) updateData.institution = institution;
    if (fonction !== undefined) updateData.fonction = fonction;
    if (notes !== undefined) updateData.notes = notes;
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
      message: 'Declaration updated successfully',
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
      message: 'Declaration deleted successfully',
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

    // Validate required fields for all participants (with normalization)
    const errors = [];
    const normalizedParticipants = participants.map((participant, index) => {
      const { nom, prenom, email, specialite, eventId, laboratoireId, dateNaissance } = participant;
      
      // Normalize data FIRST before validation (convert to string to handle Excel number conversions)
      const normalizedNom = nom ? normalizeName(String(nom).trim()) : '';
      const normalizedPrenom = prenom ? normalizeName(String(prenom).trim()) : '';
      const normalizedEmail = email ? normalizeEmail(String(email).trim()) : '';
      const normalizedTelephone = participant.telephone ? normalizePhone(String(participant.telephone).trim()) : null;
      
      // Check required fields after normalization
      if (!normalizedNom || !normalizedPrenom || !normalizedEmail || !specialite) {
        const missing = [];
        if (!normalizedNom) missing.push('nom');
        if (!normalizedPrenom) missing.push('prenom');
        if (!normalizedEmail) missing.push('email');
        if (!specialite) missing.push('specialite');
        errors.push(`Row ${index + 2}: Missing required fields: ${missing.join(', ')}`);
      }
      
      if (!eventId) {
        errors.push(`Row ${index + 2}: Missing eventId`);
      }
      
      if (!laboratoireId) {
        errors.push(`Row ${index + 2}: Missing laboratoireId`);
      }

      // Validate email format (after normalization)  
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (normalizedEmail && !emailRegex.test(normalizedEmail)) {
        console.error(`❌ [Import] Email validation failed for Row ${index + 2}:`, {
          original: email,
          stringified: String(email).trim(),
          normalized: normalizedEmail,
          hasSpaces: normalizedEmail.includes(' '),
          length: normalizedEmail.length,
        });
        errors.push(`Row ${index + 2}: Invalid email format - Original: "${email}" → Normalized: "${normalizedEmail}"`);
      }

      // Validate date format if provided
      if (dateNaissance && !/^(0[1-9]|[12][0-9]|3[01])\/(0[1-9]|1[012])\/(19|20)\d{2}$/.test(dateNaissance)) {
        errors.push(`Row ${index + 2}: Invalid date format (expected DD/MM/YYYY, got "${dateNaissance}")`);
      }

      return {
        ...participant,
        normalizedNom,
        normalizedPrenom,
        normalizedEmail,
        normalizedTelephone,
      };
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
    const skippedDuplicates = [];
    const allChanges = [];

    // Get all existing declarations for duplicate checking
    const allExistingDeclarations = await prisma.priseEnCharge.findMany({
      where: {
        eventId: { in: eventIds },
        laboratoireId: { in: laboratoireIds },
      },
      select: {
        id: true,
        nom: true,
        prenom: true,
        email: true,
        telephone: true,
        institution: true,
        eventId: true,
        laboratoireId: true,
        statut: true,
      },
    });

    for (const participant of normalizedParticipants) {
      try {
        // Get changes for this participant
        const participantChanges = getChangeSummary(participant, {
          nom: participant.normalizedNom,
          prenom: participant.normalizedPrenom,
          email: participant.normalizedEmail,
          phone: participant.normalizedTelephone,
        });

        if (participantChanges.length > 0) {
          allChanges.push({
            participant: `${participant.nom} ${participant.prenom}`,
            changes: participantChanges
          });
        }

        // Check for duplicates
        const relevantExisting = allExistingDeclarations.filter(
          d => d.eventId === participant.eventId && d.laboratoireId === participant.laboratoireId
        );

        const duplicates = findDuplicates(relevantExisting, {
          nom: participant.normalizedNom,
          prenom: participant.normalizedPrenom,
          email: participant.normalizedEmail,
          phone: participant.normalizedTelephone,
          institution: participant.institution,
        });

        // Handle duplicates: DELETE existing records and create new ones from Excel
        if (duplicates.length > 0) {
          console.log(`🔄 [Import] Found ${duplicates.length} duplicate(s) for: ${participant.normalizedNom} ${participant.normalizedPrenom}`);
          
          // DELETE all duplicate records from database
          const duplicateIds = duplicates.map(d => d.existingRegistration.id);
          const deleteResult = await prisma.priseEnCharge.deleteMany({
            where: {
              id: { in: duplicateIds }
            }
          });
          
          console.log(`🗑️  [Import] Deleted ${deleteResult.count} existing duplicate(s)`);
          
          // Track what was deleted
          skippedDuplicates.push({
            participant: {
              nom: participant.normalizedNom,
              prenom: participant.normalizedPrenom,
              email: participant.normalizedEmail,
            },
            deleted: deleteResult.count,
            replacedWith: 'new record from Excel',
            duplicates: duplicates.map(d => ({
              id: d.existingRegistration.id,
              confidence: d.confidence,
              reasons: d.reasons,
            })),
          });
        }

        console.log(`✅ [Import] Creating: ${participant.normalizedNom} ${participant.normalizedPrenom} (${participant.normalizedEmail})`);

        const priseEnCharge = await prisma.priseEnCharge.create({
          data: {
            nom: participant.normalizedNom,
            prenom: participant.normalizedPrenom,
            email: participant.normalizedEmail,
            specialite: participant.specialite ? participant.specialite.trim() : null,
            dateNaissance: participant.dateNaissance ? parseDateDDMMYYYY(participant.dateNaissance) : null,
            carteIdentite: participant.carteIdentite || null,
            telephone: participant.normalizedTelephone,
            ville: participant.ville ? participant.ville.trim() : null,
            codePostal: participant.codePostal || participant.code_postal || null,
            adresse: participant.adresse ? participant.adresse.trim() : null,
            institution: participant.institution ? participant.institution.trim() : null,
            fonction: participant.fonction ? participant.fonction.trim() : null,
            notes: participant.notes || null,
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

    console.log(`✅ [PriseEnCharge] Import complete: ${created.length} created, ${failed.length} failed, ${skippedDuplicates.length} duplicate(s) deleted and replaced`);

    // ── Run AI matching on all newly created records ───────────────────────────
    let aiProcessed = 0;
    try {
      const PYTHON_URL = process.env.PYTHON_AI_URL || 'http://localhost:5002';
      const fetch = require('node-fetch');

      // Group created records by event+lab to reuse registration lists
      const regsByEventLab = {};
      for (const pec of created) {
        const key = `${pec.eventId}|${pec.laboratoireId}`;
        if (!regsByEventLab[key]) {
          regsByEventLab[key] = await prisma.eventRegistration.findMany({
            where: { eventId: pec.eventId, requestedLaboratoryId: pec.laboratoireId },
          });
        }
        const regs = regsByEventLab[key];
        if (regs.length === 0) continue;

        const candidates = regs.map(r => ({
          id: r.id, nom: r.nom, prenom: r.prenom,
          dateNaissance: r.dateNaissance ? r.dateNaissance.toISOString() : null,
          carteIdentite: r.carteIdentite || null, email: r.email, specialite: r.specialty || null,
        }));

        const payload = {
          declaration: {
            id: pec.id, nom: pec.nom, prenom: pec.prenom,
            dateNaissance: pec.dateNaissance ? pec.dateNaissance.toISOString() : null,
            carteIdentite: pec.carteIdentite, email: pec.email, specialite: pec.specialite,
          },
          candidates: candidates.map(c => ({
            id: c.id, nom: c.nom, prenom: c.prenom,
            dateNaissance: c.dateNaissance || null,
            carteIdentite: c.carteIdentite || null, email: c.email, specialite: c.specialite,
          })),
        };

        const pyRes = await fetch(`${PYTHON_URL}/match`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!pyRes.ok) continue;

        const aiResult = await pyRes.json();
        const { bestScore, matches } = aiResult;

        await prisma.resultatCorrespondance.deleteMany({ where: { priseEnChargeId: pec.id } });
        for (const m of matches) {
          await prisma.resultatCorrespondance.create({
            data: {
              priseEnChargeId: pec.id, eventRegistrationId: m.candidate.id,
              score: m.overall / 100,
              typeCorrespondance: m.overall >= 85 ? 'haute' : m.overall >= 60 ? 'partielle' : 'faible',
              statut: 'en_attente_validation',
              scoreNom: m.scoreNom / 100, scorePrenom: m.scoreNom / 100,
              scoreDateNaissance: m.scoreDateNaissance / 100, scoreCIN: m.scoreCIN / 100, scoreEmail: m.scoreEmail / 100,
            },
          });
        }

        // Store score only — status stays en_attente, lab decides
        await prisma.priseEnCharge.update({ where: { id: pec.id }, data: { scoreSimilarite: bestScore } });

        aiProcessed++;
      }
      console.log(`🤖 [Import AI] processed=${aiProcessed} (scores stored, no auto-validate)`);
    } catch (aiErr) {
      console.warn('⚠️ [Import AI] AI matching skipped (service unavailable):', aiErr.message);
    }

    res.status(201).json({
      success: true,
      message: `Successfully imported ${created.length} participant(s)${skippedDuplicates.length > 0 ? ` (deleted ${skippedDuplicates.length} existing duplicate(s))` : ''}`,
      data: {
        created: created.length,
        failed: failed.length,
        duplicatesDeleted: skippedDuplicates.length,
        aiMatching: { processed: aiProcessed },
        failedDetails: failed.length > 0 ? failed : undefined,
        duplicatesDetails: skippedDuplicates.length > 0 ? skippedDuplicates : undefined,
        normalizedFields: allChanges.length > 0 ? {
          total: allChanges.length,
          details: allChanges
        } : undefined,
      },
      summary: {
        total: normalizedParticipants.length,
        created: created.length,
        failed: failed.length,
        duplicatesDeleted: skippedDuplicates.length,
      }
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

/**
 * Analyze parsed rows before import: detect name swaps, date issues, email typos,
 * and within-batch duplicates. Returns per-row issues for the review UI.
 * POST /api/prises-en-charge/analyze-preview
 */
exports.analyzePreview = async (req, res) => {
  try {
    const { participants, eventId, laboratoireId } = req.body;

    if (!participants || !Array.isArray(participants) || participants.length === 0) {
      return res.status(400).json({ success: false, message: 'No participants data provided' });
    }

    const PYTHON_URL = process.env.PYTHON_AI_URL || 'http://localhost:5002';

    const buildSolutionText = (solution = {}, type = '') => {
      if (solution.message) return String(solution.message);

      if (solution.fields && typeof solution.fields === 'object') {
        const keys = Object.keys(solution.fields);
        if (keys.includes('nom') && keys.includes('email')) return 'Swap Last Name and Email values';
        if (keys.includes('prenom') && keys.includes('email')) return 'Swap First Name and Email values';
        if (keys.length === 1) {
          const [k] = keys;
          const label = k === 'nom'
            ? 'Last Name'
            : k === 'prenom'
              ? 'First Name'
              : k === 'email'
                ? 'Email'
                : k === 'dateNaissance'
                  ? 'Date of Birth'
                  : k;
          return `Set ${label} to suggested value`;
        }
        return 'Apply mapped field corrections';
      }

      if (type === 'swap_columns' && Array.isArray(solution.columns)) {
        return `Swap ${solution.columns.map(c => c).join(' ↔ ')}`;
      }

      if (type === 'swap_names') return 'Swap last name and first name';
      if (type === 'fix_email' && solution.value) return `Replace with ${solution.value}`;
      if (type === 'fix_date' && solution.value) return `Replace with ${solution.value}`;
      if (type === 'move_value' && solution.target_column) return `Move this value to ${solution.target_column}`;
      if (type === 'split_field' && solution.fields) return 'Split the full name into two fields';
      if (type === 'fix_shifted_fields' && solution.fields) return 'Fix shifted fields using suggested mapping';
      if (type === 'remove_duplicate') return 'Remove this duplicate row';
      if (type === 'ask_user') return 'User confirmation required';

      return 'Apply the suggested correction';
    };

    const isValidEmail = (value) => {
      if (!value) return false;
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value).trim());
    };

    const detectDatasetColumnMixups = (rows) => {
      const safeRows = Array.isArray(rows) ? rows : [];
      const total = safeRows.length;
      if (total < 5) return [];

      const makeSwapIssue = (sourceField, targetField, sourceLabel, targetLabel, sourceLooksLikeCount, targetInvalidCount, sourceTotal, targetTotal) => {
        const sourceRate = sourceTotal > 0 ? sourceLooksLikeCount / sourceTotal : 0;
        const targetRate = targetTotal > 0 ? targetInvalidCount / targetTotal : 0;

        // Moderate signal: at least 2 rows show the pattern in each direction.
        if (sourceLooksLikeCount < 2 || targetInvalidCount < 2) return null;
        if (sourceRate < 0.38 || targetRate < 0.38) return null;

        const confidence = Math.min(0.99, Math.max(0.65, (sourceRate + targetRate) / 2));
        return {
          type: 'swap_columns',
          severity: confidence >= 0.8 ? 'high' : 'medium',
          confidence: Number(confidence.toFixed(2)),
          problem: `${sourceLabel} seems to contain mostly email values while ${targetLabel} contains mostly non-email name-like values.`,
          why: [
            `${sourceLooksLikeCount}/${sourceTotal} rows in ${sourceLabel} look like emails`,
            `${targetInvalidCount}/${targetTotal} rows in ${targetLabel} are not valid emails but look like names`,
          ],
          solution: {
            type: 'swap_columns',
            columns: [sourceField, targetField],
            message: `Swap ${sourceLabel} and ${targetLabel}`,
          },
          solutionText: `Swap ${sourceLabel} and ${targetLabel}`,
          patternAnalysis: {
            sourceField,
            targetField,
            sourceRate: Number(sourceRate.toFixed(2)),
            targetRate: Number(targetRate.toFixed(2)),
          },
        };
      };

      const countSignals = (nameField) => {
        let nameTotal = 0;
        let nameLooksLikeEmail = 0;
        let emailTotal = 0;
        let emailInvalidNameLike = 0;

        for (const row of safeRows) {
          const nameValue = row?.[nameField] ? String(row[nameField]).trim() : '';
          const emailValue = row?.email ? String(row.email).trim() : '';

          if (nameValue) {
            nameTotal++;
            if (isValidEmail(nameValue)) nameLooksLikeEmail++;
          }

          if (emailValue) {
            emailTotal++;
            const nameLike = /[a-zA-ZÀ-ÿ]/.test(emailValue);
            if (!isValidEmail(emailValue) && nameLike) emailInvalidNameLike++;
          }
        }

        return { nameTotal, nameLooksLikeEmail, emailTotal, emailInvalidNameLike };
      };

      const issues = [];
      const nomSignals = countSignals('nom');
      const nomSwap = makeSwapIssue(
        'nom',
        'email',
        'Last Name',
        'Email',
        nomSignals.nameLooksLikeEmail,
        nomSignals.emailInvalidNameLike,
        nomSignals.nameTotal,
        nomSignals.emailTotal
      );
      if (nomSwap) issues.push(nomSwap);

      const prenomSignals = countSignals('prenom');
      const prenomSwap = makeSwapIssue(
        'prenom',
        'email',
        'First Name',
        'Email',
        prenomSignals.nameLooksLikeEmail,
        prenomSignals.emailInvalidNameLike,
        prenomSignals.nameTotal,
        prenomSignals.emailTotal
      );
      if (prenomSwap) issues.push(prenomSwap);

      return issues;
    };

    const mergeGlobalIssues = (existing, inferred) => {
      const out = Array.isArray(existing) ? [...existing] : [];
      const seen = new Set(
        out
          .map((g) => {
            if (g?.type !== 'swap_columns' || !Array.isArray(g?.solution?.columns)) return null;
            return `${g.type}:${g.solution.columns.join('|')}`;
          })
          .filter(Boolean)
      );

      for (const issue of inferred || []) {
        const key = issue?.type === 'swap_columns' && Array.isArray(issue?.solution?.columns)
          ? `${issue.type}:${issue.solution.columns.join('|')}`
          : `${issue?.type || 'unknown'}:${issue?.problem || ''}`;
        if (seen.has(key)) continue;
        seen.add(key);
        out.push(issue);
      }

      return out;
    };

    const inferSuggestedFix = (issueType, issueFields, participant, existingFix) => {
      if (existingFix && Object.keys(existingFix).length > 0) return existingFix;

      const nom = participant?.nom ? String(participant.nom).trim() : '';
      const prenom = participant?.prenom ? String(participant.prenom).trim() : '';
      const email = participant?.email ? String(participant.email).trim() : '';
      const looksLikeNameText = (v) => /[a-zA-ZÀ-ÿ]/.test(String(v || '')) && !isValidEmail(v);

      const fields = Array.isArray(issueFields) ? issueFields : [];

      if (issueType === 'misplaced_data' || issueType === 'name_in_email_field' || issueType === 'email_in_name_field') {
        // Strong row-level pattern inference (works even when issue.field only contains one column).
        if (isValidEmail(nom) && email && !isValidEmail(email) && looksLikeNameText(email)) {
          return { nom: email, email: nom };
        }

        if (isValidEmail(prenom) && email && !isValidEmail(email) && looksLikeNameText(email)) {
          return { prenom: email, email: prenom };
        }

        if (!isValidEmail(email)) {
          if (isValidEmail(nom)) return { nom: email || '', email: nom };
          if (isValidEmail(prenom)) return { prenom: email || '', email: prenom };
        }

        if (fields.includes('nom') && fields.includes('email')) {
          if (isValidEmail(nom) && email && !isValidEmail(email)) return { nom: email, email: nom };
          if (isValidEmail(nom) && !email) return { nom: '', email: nom };
        }

        if (fields.includes('prenom') && fields.includes('email')) {
          if (isValidEmail(prenom) && email && !isValidEmail(email)) return { prenom: email, email: prenom };
          if (isValidEmail(prenom) && !email) return { prenom: '', email: prenom };
        }

        if (fields.length === 1 && fields[0] === 'email' && email && !isValidEmail(email)) {
          if (!nom) return { nom: email, email: '' };
          if (!prenom) return { prenom: email, email: '' };
        }
      }

      return null;
    };

    const mapPythonPreviewResult = (pythonData) => {
      const globalIssues = Array.isArray(pythonData?.global_issues)
        ? pythonData.global_issues.map((g) => ({
            type: g.type,
            severity: g.severity || 'medium',
            confidence: g.confidence ?? 0,
            problem: g.problem || g.message || 'Structural issue detected',
            why: Array.isArray(g.why) ? g.why : [],
            solution: g.solution || null,
            solutionText: buildSolutionText(g.solution || {}, g.solution?.type || g.type),
            patternAnalysis: g.pattern_analysis || null,
          }))
        : [];

      const issues = Array.isArray(pythonData?.rows)
        ? pythonData.rows.map((row) => {
            const rowIndex = typeof row.row_index === 'number' ? row.row_index : 0;
            const participant = participants[rowIndex] || {};

            return {
              rowIndex,
              participant: {
                nom: participant.nom ? String(participant.nom).trim() : '',
                prenom: participant.prenom ? String(participant.prenom).trim() : '',
                email: participant.email ? String(participant.email).trim() : '',
              },
              issues: Array.isArray(row.issues)
                ? row.issues.map((issue) => {
                    const solution = issue.solution || {};
                    const baseSuggestedFix = solution.fields && typeof solution.fields === 'object'
                      ? solution.fields
                      : solution.mapping && typeof solution.mapping === 'object'
                        ? solution.mapping
                        : (solution.target_column && solution.value !== undefined && solution.value !== null)
                          ? { [solution.target_column]: String(solution.value) }
                          : null;

                    const inferredFix = inferSuggestedFix(
                      issue.type,
                      Array.isArray(issue.field) ? issue.field : [],
                      participant,
                      baseSuggestedFix
                    );
                    const suggestedFix = inferredFix;

                    const solutionText = suggestedFix
                      ? buildSolutionText({ ...solution, fields: suggestedFix }, issue.type)
                      : buildSolutionText(solution, issue.type);

                    let duplicateOfRow;
                    if (solution.type === 'remove_duplicate' && typeof solution.message === 'string') {
                      const match = solution.message.match(/row\s+(\d+)/i);
                      if (match) duplicateOfRow = Math.max(0, Number(match[1]) - 1);
                    }

                    return {
                      type: issue.type,
                      severity: issue.severity || 'medium',
                      field: Array.isArray(issue.field) ? issue.field : [],
                      message: Array.isArray(issue.why) && issue.why.length > 0
                        ? String(issue.why[0])
                        : (issue.problem || buildSolutionText(solution, issue.type)),
                      solutionText,
                      suggestedFix,
                      autoFixable: Boolean(suggestedFix) && !['remove_duplicate'].includes(solution.type),
                      duplicateOfRow,
                      existingRecord: null,
                    };
                  })
                : [],
            };
          })
        : [];

      const inferredGlobalIssues = detectDatasetColumnMixups(participants);
      const mergedGlobalIssues = mergeGlobalIssues(globalIssues, inferredGlobalIssues);

      return {
        totalRows: pythonData?.total_rows ?? participants.length,
        rowsWithIssues: issues.length,
        issues,
        globalIssues: mergedGlobalIssues,
      };
    };

    // Try the Python AI first. If it is unavailable, fall back to JS heuristics.
    try {
      const pythonResponse = await fetch(`${PYTHON_URL}/analyze-dataset`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rows: participants.map((p, index) => ({
            row_index: index,
            nom: p.nom ? String(p.nom).trim() : '',
            prenom: p.prenom ? String(p.prenom).trim() : '',
            email: p.email ? String(p.email).trim() : '',
            date: p.dateNaissance || p.date || '',
            telephone: p.telephone || '',
            specialite: p.specialite || '',
            ville: p.ville || '',
            institution: p.institution || '',
            fonction: p.fonction || '',
          })),
        }),
      });

      if (pythonResponse.ok) {
        const pythonData = await pythonResponse.json();
        return res.json({
          success: true,
          data: mapPythonPreviewResult(pythonData),
        });
      }
    } catch (pythonError) {
      console.warn('⚠️ [analyzePreview] Python AI unavailable, using JS fallback:', pythonError.message || pythonError);
    }

    const issues = [];

    // ── Pre-flight: structural checks (column mix-ups, full name in one field, email typos)
    // These run on every row before any deeper analysis.
    const preflightMap = {};
    for (const { rowIndex, issues: pIssues } of runPreflightChecks(participants)) {
      preflightMap[rowIndex] = pIssues;
    }

    // Load existing declarations for database duplicate check
    let existingDeclarations = [];
    if (eventId && laboratoireId) {
      existingDeclarations = await prisma.priseEnCharge.findMany({
        where: { eventId, laboratoireId },
        select: { id: true, nom: true, prenom: true, email: true, telephone: true, institution: true },
      });
    }

    for (let i = 0; i < participants.length; i++) {
      const p = participants[i];
      // Start with any pre-flight issues already detected for this row
      const rowIssues = preflightMap[i] ? [...preflightMap[i]] : [];
      const nom = p.nom ? String(p.nom).trim() : '';
      const prenom = p.prenom ? String(p.prenom).trim() : '';
      const email = p.email ? String(p.email).trim() : '';
      const dateNaissance = p.dateNaissance ? String(p.dateNaissance).trim() : '';

      // 1. Name swap: prenom contains a known last-name pattern or nom is a known first name
      const nomIsFirstName = isLikelyFirstName(nom);
      const prenomIsFirstName = isLikelyFirstName(prenom);
      if (nomIsFirstName && !prenomIsFirstName && prenom) {
        rowIssues.push({
          type: 'name_swap',
          severity: 'high',
          field: ['nom', 'prenom'],
          message: `"${nom}" looks like a first name and "${prenom}" looks like a last name — they may be swapped.`,
          suggestedFix: { nom: prenom, prenom: nom },
          autoFixable: true,
        });
      } else if (prenomIsFirstName && !nomIsFirstName && nom) {
        // No issue — looks correct
      } else if (nomIsFirstName && prenomIsFirstName) {
        // Both look like first names — flag for review
        rowIssues.push({
          type: 'name_ambiguous',
          severity: 'medium',
          field: ['nom', 'prenom'],
          message: `Both "${nom}" and "${prenom}" could be first names. Please verify which is the last name.`,
          suggestedFix: null,
          autoFixable: false,
        });
      }

      // 2. Date issues
      if (dateNaissance) {
        const dateIssue = detectDateIssue(dateNaissance);
        if (dateIssue) {
          rowIssues.push({
            type: dateIssue.type,
            severity: dateIssue.severity,
            field: ['dateNaissance'],
            message: dateIssue.reason,
            suggestedFix: { dateNaissance: dateIssue.suggested },
            autoFixable: dateIssue.type !== 'date_possibly_inverted',
          });
        }
      }

      // 3. Email typo (skip if preflight already flagged it)
      const preflightAlreadyFlaggedEmailTypo = rowIssues.some(iss => iss.type === 'email_typo');
      if (email && !preflightAlreadyFlaggedEmailTypo) {
        const emailIssue = detectEmailTypo(email);
        if (emailIssue) {
          rowIssues.push({
            type: 'email_typo',
            severity: 'high',
            field: ['email'],
            message: `Email domain "${emailIssue.domain}" may be a typo. Suggested: "${emailIssue.correctedDomain}".`,
            suggestedFix: { email: emailIssue.corrected },
            autoFixable: true,
          });
        }
      }

      // 4. Within-batch duplicates (check against earlier rows)
      for (let j = 0; j < i; j++) {
        const other = participants[j];
        const otherEmail = other.email ? String(other.email).trim().toLowerCase() : '';
        const thisEmail = email.toLowerCase();
        if (otherEmail && thisEmail && otherEmail === thisEmail) {
          rowIssues.push({
            type: 'batch_duplicate',
            severity: 'high',
            field: ['email'],
            message: `Duplicate of row ${j + 1}: same email "${email}".`,
            suggestedFix: null,
            autoFixable: false,
            duplicateOfRow: j,
          });
          break;
        }
        const nomSim = calculateStringSimilarity(
          normalizeName(nom) + ' ' + normalizeName(prenom),
          normalizeName(String(other.nom || '').trim()) + ' ' + normalizeName(String(other.prenom || '').trim())
        );
        if (nomSim > 0.9 && !otherEmail) {
          rowIssues.push({
            type: 'batch_duplicate',
            severity: 'medium',
            field: ['nom', 'prenom'],
            message: `Row ${j + 1} has a very similar name. Possible duplicate.`,
            suggestedFix: null,
            autoFixable: false,
            duplicateOfRow: j,
          });
          break;
        }
      }

      // 5. Database duplicates
      if (existingDeclarations.length > 0) {
        const dbDups = findDuplicates(existingDeclarations, {
          nom: normalizeName(nom),
          prenom: normalizeName(prenom),
          email: email.toLowerCase(),
        });
        if (dbDups.length > 0) {
          const top = dbDups[0];
          rowIssues.push({
            type: 'db_duplicate',
            severity: 'medium',
            field: ['nom', 'prenom', 'email'],
            message: `Already exists in database: "${top.existingRegistration.nom} ${top.existingRegistration.prenom}" (${top.confidence}% match). Will be replaced.`,
            suggestedFix: null,
            autoFixable: false,
            existingRecord: {
              id: top.existingRegistration.id,
              nom: top.existingRegistration.nom,
              prenom: top.existingRegistration.prenom,
              email: top.existingRegistration.email,
              confidence: top.confidence,
            },
          });
        }
      }

      if (rowIssues.length > 0) {
        issues.push({ rowIndex: i, participant: { nom, prenom, email }, issues: rowIssues });
      }
    }

    const inferredGlobalIssues = detectDatasetColumnMixups(participants);
    const hasColumnSwap = inferredGlobalIssues.some(g => g.type === 'swap_columns');

    // When a structural column swap is detected, the per-row email/name mix-up issues
    // are all just symptoms of the same structural problem — suppress them to reduce noise.
    const finalIssues = hasColumnSwap
      ? issues
          .map(r => ({
            ...r,
            issues: r.issues.filter(iss => !['email_in_name_field', 'name_in_email_field'].includes(iss.type)),
          }))
          .filter(r => r.issues.length > 0)
      : issues;

    res.json({
      success: true,
      data: {
        totalRows: participants.length,
        rowsWithIssues: finalIssues.length,
        issues: finalIssues,
        globalIssues: inferredGlobalIssues,
      },
    });
  } catch (error) {
    console.error('❌ [analyzePreview] Error:', error);
    res.status(500).json({ success: false, message: 'Analysis failed', error: error.message });
  }
};


/**
 * Detect duplicates for a specific event and laboratory
 * GET /api/prises-en-charge/duplicates?eventId=xxx&laboratoireId=xxx
 */
exports.detectDuplicates = async (req, res) => {
  try {
    const { eventId, laboratoireId } = req.query;

    if (!eventId || !laboratoireId) {
      return res.status(400).json({
        success: false,
        message: 'eventId and laboratoireId are required',
      });
    }

    console.log('🔍 [PriseEnCharge] Detecting duplicates for event:', eventId, 'laboratory:', laboratoireId);

    const declarations = await prisma.priseEnCharge.findMany({
      where: {
        eventId,
        laboratoireId,
      },
      select: {
        id: true,
        nom: true,
        prenom: true,
        email: true,
        telephone: true,
        institution: true,
        specialite: true,
        statut: true,
        dateCreation: true,
      },
      orderBy: {
        dateCreation: 'desc',
      },
    });

    console.log(`📋 [PriseEnCharge] Found ${declarations.length} declarations to analyze`);

    // Find duplicates
    const duplicateGroups = [];
    const processed = new Set();

    for (let i = 0; i < declarations.length; i++) {
      if (processed.has(declarations[i].id)) continue;

      const currentDeclaration = declarations[i];
      const potentialDuplicates = [];

      for (let j = i + 1; j < declarations.length; j++) {
        if (processed.has(declarations[j].id)) continue;

        const result = checkDuplicate(currentDeclaration, {
          nom: declarations[j].nom,
          prenom: declarations[j].prenom,
          email: declarations[j].email,
          phone: declarations[j].telephone,
          institution: declarations[j].institution,
        });

        if (result.isDuplicate) {
          potentialDuplicates.push({
            ...declarations[j],
            confidence: result.confidence,
            reasons: result.reasons,
          });
          processed.add(declarations[j].id);
        }
      }

      if (potentialDuplicates.length > 0) {
        duplicateGroups.push({
          original: currentDeclaration,
          duplicates: potentialDuplicates,
          count: potentialDuplicates.length + 1,
        });
        processed.add(currentDeclaration.id);
      }
    }

    console.log(`✅ [PriseEnCharge] Found ${duplicateGroups.length} duplicate groups`);

    res.status(200).json({
      success: true,
      data: {
        totalDeclarations: declarations.length,
        duplicateGroups: duplicateGroups.length,
        groups: duplicateGroups,
        uniqueDeclarations: declarations.length - processed.size,
      },
    });
  } catch (error) {
    console.error('❌ [PriseEnCharge] Error detecting duplicates:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to detect duplicates',
      error: error.message,
    });
  }
};

/**
 * POST /api/prises-en-charge/bulk-match
 * Run AI matching on all pending declarations for a lab/event
 */
exports.bulkRunAIMatching = async (req, res) => {
  try {
    const { laboratoireId, eventId } = req.body;
    if (!laboratoireId) {
      return res.status(400).json({ success: false, message: 'laboratoireId is required' });
    }

    const where = { laboratoireId, statut: 'en_attente' };
    if (eventId) where.eventId = eventId;

    const pending = await prisma.priseEnCharge.findMany({ where, select: { id: true } });
    if (pending.length === 0) {
      return res.status(200).json({ success: true, message: 'No pending declarations', data: { processed: 0, autoValidated: 0, failed: 0 } });
    }

    const PYTHON_URL = process.env.PYTHON_AI_URL || 'http://localhost:5002';
    const fetch = require('node-fetch');

    let processed = 0, failed = 0;

    // Get lab userId once for notifications
    const lab = await prisma.laboratoire.findUnique({ where: { id: laboratoireId } });

    for (const { id } of pending) {
      try {
        const pec = await prisma.priseEnCharge.findUnique({ where: { id } });

        // Option B: match against sponsorship requests for this lab
        const regs = await prisma.eventRegistration.findMany({
          where: { eventId: pec.eventId, requestedLaboratoryId: pec.laboratoireId },
        });
        if (regs.length === 0) continue;

        const candidates = regs.map(r => ({
          id: r.id, nom: r.nom, prenom: r.prenom,
          dateNaissance: r.dateNaissance ? r.dateNaissance.toISOString() : null,
          carteIdentite: r.carteIdentite || null,
          email: r.email, specialite: r.specialty || null,
        }));

        const payload = {
          declaration: {
            id: pec.id, nom: pec.nom, prenom: pec.prenom,
            dateNaissance: pec.dateNaissance ? pec.dateNaissance.toISOString() : null,
            carteIdentite: pec.carteIdentite, email: pec.email, specialite: pec.specialite,
          },
          candidates: candidates.map(c => ({
            id: c.id, nom: c.nom, prenom: c.prenom,
            dateNaissance: c.dateNaissance || null,
            carteIdentite: c.carteIdentite || null,
            email: c.email, specialite: c.specialite,
          })),
        };

        const pyRes = await fetch(`${PYTHON_URL}/match`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!pyRes.ok) { failed++; continue; }

        const aiResult = await pyRes.json();
        const { bestScore, matches } = aiResult;

        // Store match history — never touch status
        await prisma.resultatCorrespondance.deleteMany({ where: { priseEnChargeId: id } });
        for (const m of matches) {
          await prisma.resultatCorrespondance.create({
            data: {
              priseEnChargeId: id, eventRegistrationId: m.candidate.id,
              score: m.overall / 100,
              typeCorrespondance: m.overall >= 85 ? 'haute' : m.overall >= 60 ? 'partielle' : 'faible',
              statut: 'en_attente_validation',
              scoreNom: m.scoreNom / 100, scorePrenom: m.scoreNom / 100,
              scoreDateNaissance: m.scoreDateNaissance / 100, scoreCIN: m.scoreCIN / 100, scoreEmail: m.scoreEmail / 100,
            },
          });
        }

        // Store score only — status stays en_attente
        await prisma.priseEnCharge.update({ where: { id }, data: { scoreSimilarite: bestScore } });

        // Notify lab user
        if (bestScore > 0 && lab) {
          const recommendation = bestScore >= 85 ? 'High confidence match'
            : bestScore >= 60 ? 'Partial match — verify manually'
            : 'Low match — review carefully';
          await prisma.notification.create({
            data: {
              destinataireId: lab.userId,
              titre: 'AI Match Found',
              message: `AI analysis for ${pec.prenom} ${pec.nom}: ${bestScore}% similarity. ${recommendation}. Please review and decide.`,
              type: 'ai_match',
            },
          });
        }

        processed++;
      } catch {
        failed++;
      }
    }

    console.log(`[bulkMatch] processed=${processed} failed=${failed} (no auto-validation)`);
    res.status(200).json({
      success: true,
      data: { total: pending.length, processed, autoValidated: 0, failed },
      message: `${processed}/${pending.length} analyzed. Review notifications to validate.`,
    });
  } catch (error) {
    console.error('❌ [bulkMatch] Error:', error.message);
    res.status(500).json({ success: false, message: 'Bulk matching failed', error: error.message });
  }
};

/**
 * POST /api/prises-en-charge/:id/run-matching
 * Run AI matching for a single PriseEnCharge against all ParticipantOfficiel of the same event.
 * Scores each candidate, stores top results in ResultatCorrespondance,
 * and updates PriseEnCharge.scoreSimilarite.
 */
exports.runAIMatching = async (req, res) => {
  try {
    const { id } = req.params;
    console.log('🤖 [runAIMatching] Starting for:', id);

    const pec = await prisma.priseEnCharge.findUnique({ where: { id } });
    if (!pec) {
      return res.status(404).json({ success: false, message: 'Declaration not found' });
    }

    // ── Option B: Match PriseEnCharge (lab declaration) against EventRegistration (sponsorship requests) ──
    const registrations = await prisma.eventRegistration.findMany({
      where: { eventId: pec.eventId, requestedLaboratoryId: pec.laboratoireId },
    });

    if (registrations.length === 0) {
      return res.status(200).json({
        success: true,
        message: 'No sponsorship requests found for this lab and event',
        data: { bestScore: 0, matches: [], totalCandidates: 0 },
      });
    }

    const candidates = registrations.map(r => ({
      id: r.id,
      nom: r.nom,
      prenom: r.prenom,
      dateNaissance: r.dateNaissance ? r.dateNaissance.toISOString() : null,
      carteIdentite: r.carteIdentite || null,
      email: r.email,
      specialite: r.specialty || null,
    }));

    console.log(`[runAIMatching] Matching declaration against ${candidates.length} sponsorship request(s)`);

    // ── Call Python AI microservice ───────────────────────────────────────────
    const PYTHON_URL = process.env.PYTHON_AI_URL || 'http://localhost:5002';
    console.log(`[runAIMatching] Using Python URL: ${PYTHON_URL}`);

    const payload = {
      declaration: {
        id: pec.id,
        nom: pec.nom,
        prenom: pec.prenom,
        dateNaissance: pec.dateNaissance ? pec.dateNaissance.toISOString() : null,
        carteIdentite: pec.carteIdentite,
        email: pec.email,
        specialite: pec.specialite,
      },
      candidates: candidates.map(c => ({
        id: c.id,
        nom: c.nom,
        prenom: c.prenom,
        dateNaissance: c.dateNaissance || null,
        carteIdentite: c.carteIdentite || null,
        email: c.email,
        specialite: c.specialite,
      })),
    };

    const fetch = require('node-fetch');
    const pyRes = await fetch(`${PYTHON_URL}/match`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      timeout: 60000,
    });

    if (!pyRes.ok) {
      const err = await pyRes.text();
      throw new Error(`Python AI service error (${pyRes.status}): ${err}`);
    }

    const aiResult = await pyRes.json();
    const { bestScore, matches } = aiResult;

    // ── Persist in ResultatCorrespondance (with eventRegistrationId) ──────────
    await prisma.resultatCorrespondance.deleteMany({ where: { priseEnChargeId: id } });
    for (const m of matches) {
      await prisma.resultatCorrespondance.create({
        data: {
          priseEnChargeId: id,
          eventRegistrationId: m.candidate.id,
          score: m.overall / 100,
          typeCorrespondance: m.overall >= 85 ? 'haute' : m.overall >= 60 ? 'partielle' : 'faible',
          statut: 'en_attente_validation',
          scoreNom: m.scoreNom / 100,
          scorePrenom: m.scoreNom / 100,
          scoreDateNaissance: m.scoreDateNaissance / 100,
          scoreCIN: m.scoreCIN / 100,
          scoreEmail: m.scoreEmail / 100,
        },
      });
    }

    // ── Store score only — status stays en_attente, lab decides ──────────────
    await prisma.priseEnCharge.update({ where: { id }, data: { scoreSimilarite: bestScore } });

    // ── Send in-app notification to the lab user ──────────────────────────────
    if (bestScore > 0) {
      const lab = await prisma.laboratoire.findUnique({ where: { id: pec.laboratoireId } });
      if (lab) {
        const recommendation = bestScore >= 85 ? 'High confidence match'
          : bestScore >= 60 ? 'Partial match — verify manually'
          : 'Low match — review carefully';
        await prisma.notification.create({
          data: {
            destinataireId: lab.userId,
            titre: 'AI Match Found',
            message: `AI analysis for ${pec.prenom} ${pec.nom}: ${bestScore}% similarity. ${recommendation}. Please review and decide.`,
            type: 'ai_match',
          },
        });
      }
    }

    // ── Format response ───────────────────────────────────────────────────────
    const regById = Object.fromEntries(registrations.map(r => [r.id, r]));
    const topMatches = matches.map(m => ({
      eventRegistration: regById[m.candidate.id] || m.candidate,
      scoreNom: m.scoreNom,
      scoreDateNaissance: m.scoreDateNaissance,
      scoreCIN: m.scoreCIN,
      scoreEmail: m.scoreEmail,
      overall: m.overall,
      confidence: m.confidence,
    }));

    console.log(`[runAIMatching] Done. Best: ${bestScore}% (${candidates.length} candidates). Notification sent.`);

    res.status(200).json({
      success: true,
      data: {
        bestScore,
        totalCandidates: candidates.length,
        matches: topMatches,
        bestMatch: topMatches[0] || null,
        autoValidated: false,
        newStatut: 'en_attente',
      },
    });
  } catch (error) {
    console.error('❌ [runAIMatching] Error:', error.message, error.code || '');
    res.status(500).json({ success: false, message: 'AI matching failed', error: error.message, code: error.code || null });
  }
};

/**
 * POST /api/prises-en-charge/:id/feedback
 * Send a validate/reject decision to the Python AI for learning
 */
exports.sendFeedback = async (req, res) => {
  try {
    const { id } = req.params;
    const { label } = req.body; // 1 = validated, 0 = rejected

    if (label !== 0 && label !== 1) {
      return res.status(400).json({ success: false, message: 'label must be 0 or 1' });
    }

    // Get best correspondance scores for this declaration
    const corr = await prisma.resultatCorrespondance.findFirst({
      where: { priseEnChargeId: id },
      orderBy: { score: 'desc' },
    });

    if (!corr) {
      // No AI scores yet — still record feedback with zeros so we accumulate
      // decisions even before AI was run
      return res.status(200).json({ success: true, message: 'No AI scores found, feedback skipped' });
    }

    const PYTHON_URL = process.env.PYTHON_AI_URL || 'http://localhost:5002';
    const fetch = require('node-fetch');

    const payload = {
      scoreNom: Math.round((corr.scoreNom || 0) * 100),
      scoreDateNaissance: Math.round((corr.scoreDateNaissance || 0) * 100),
      scoreCIN: Math.round((corr.scoreCIN || 0) * 100),
      scoreEmail: Math.round((corr.scoreEmail || 0) * 100),
      has_dob: (corr.scoreDateNaissance || 0) > 0,
      has_cin: (corr.scoreCIN || 0) > 0,
      label,
    };

    const pyRes = await fetch(`${PYTHON_URL}/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const result = await pyRes.json();
    console.log(`🎓 [feedback] label=${label} samples=${result.samples} retrained=${result.retrained}`);

    res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error('❌ [feedback] Error:', error.message);
    // Don't fail the request — feedback is best-effort
    res.status(200).json({ success: true, message: 'Feedback skipped (service unavailable)' });
  }
};

/**
 * GET /api/prises-en-charge/model-status
 * Get AI model training status
 */
exports.getModelStatus = async (req, res) => {
  try {
    const PYTHON_URL = process.env.PYTHON_AI_URL || 'http://localhost:5002';
    const fetch = require('node-fetch');
    const pyRes = await fetch(`${PYTHON_URL}/model-status`);
    const status = await pyRes.json();
    res.status(200).json({ success: true, data: status });
  } catch (error) {
    res.status(200).json({ success: true, data: { trained: false, samples: 0, minSamples: 10, modelUsed: 'weighted', accuracy: null } });
  }
};

/**
 * POST /api/prises-en-charge/:id/send-badge
 * Generate a PDF badge and send it by email to the participant.
 * Only allowed for validated (VALIDE) declarations.
 */
exports.sendBadge = async (req, res) => {
  try {
    const { id } = req.params;

    const pec = await prisma.priseEnCharge.findUnique({
      where: { id },
      include: { event: true, laboratoire: true },
    });

    if (!pec) {
      return res.status(404).json({ success: false, message: 'Declaration not found' });
    }

    if (pec.statut !== 'valide' && pec.statut !== 'VALIDE') {
      return res.status(400).json({
        success: false,
        message: 'Badge can only be sent for validated declarations',
      });
    }

    if (!pec.email) {
      return res.status(400).json({
        success: false,
        message: 'Participant email is required to send the badge',
      });
    }

    const eventName = pec.event?.nom || '';
    const eventDate = pec.event?.dateDebut
      ? new Date(pec.event.dateDebut).toLocaleDateString('en-US', {
          year: 'numeric', month: 'long', day: 'numeric',
        })
      : '';
    const eventLocation = (() => {
      const loc = pec.event?.location;
      if (!loc) return '';
      if (typeof loc === 'string') return loc;
      if (typeof loc === 'object') return loc.address || loc.city || loc.name || '';
      return '';
    })();
    const laboratoryName = pec.laboratoire?.nomLaboratoire || '';

    // Ensure a Badge DB record exists so check-in works
    let badge = await prisma.badge.findFirst({ where: { priseEnChargeId: id } });
    if (!badge) {
      const badgeId = 'HDR-' + crypto.randomBytes(4).toString('hex').toUpperCase();
      const qrToken = jwt.sign(
        { bid: badgeId, eid: pec.eventId, type: 'checkin' },
        process.env.JWT_SECRET,
        { expiresIn: '365d' },
      );
      badge = await prisma.badge.create({
        data: {
          badgeId,
          qrToken,
          participantName:  `${pec.prenom} ${pec.nom}`,
          participantEmail: pec.email,
          specialty:        pec.specialite || '',
          laboratoryName,
          eventId:          pec.eventId,
          priseEnChargeId:  id,
        },
      });
    } else {
      // Refresh lab name in case it changed
      let needsNewToken = false;
      try { jwt.verify(badge.qrToken, process.env.JWT_SECRET); } catch { needsNewToken = true; }
      const updateData = { laboratoryName };
      if (needsNewToken) {
        updateData.qrToken = jwt.sign(
          { bid: badge.badgeId, eid: pec.eventId, type: 'checkin' },
          process.env.JWT_SECRET,
          { expiresIn: '365d' },
        );
      }
      badge = await prisma.badge.update({ where: { id: badge.id }, data: updateData });
    }

    const badgeBuffer = await generateBadge({
      prenom: pec.prenom,
      nom: pec.nom,
      email: pec.email,
      specialite: pec.specialite || '',
      eventName,
      eventDate,
      eventLocation,
      laboratoryName,
      priseEnChargeId: badge.id,
      qrToken: badge.qrToken,
    });

    await sendBadgeEmail(
      pec.email,
      `${pec.prenom} ${pec.nom}`,
      eventName,
      eventDate,
      laboratoryName,
      badgeBuffer,
    );
    await prisma.badge.update({ where: { id: badge.id }, data: { emailedAt: new Date() } });

    console.log(`✅ [Badge] Sent to ${pec.email} for declaration ${id}`);

    res.status(200).json({
      success: true,
      message: `Badge sent to ${pec.email}`,
    });
  } catch (error) {
    console.error('❌ [Badge] Error sending badge:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate or send badge',
      error: error.message,
    });
  }
};

