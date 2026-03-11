const prisma = require('../config/database');
const { 
  normalizeName, 
  normalizeEmail, 
  normalizePhone,
  getChangeSummary,
  findDuplicates,
  checkDuplicate
} = require('../utils/dataCleanup');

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
  // JS Date expects: new Date(year, month - 1, day)
  const day = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10) - 1; // Month is 0-indexed
  const year = parseInt(parts[2], 10);
  return new Date(year, month, day);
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

    if (duplicates.length > 0) {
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
            participantOfficiel: true,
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

    res.status(201).json({
      success: true,
      message: `Successfully imported ${created.length} participant(s)${skippedDuplicates.length > 0 ? ` (deleted ${skippedDuplicates.length} existing duplicate(s))` : ''}`,
      data: {
        created: created.length,
        failed: failed.length,
        duplicatesDeleted: skippedDuplicates.length,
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
 * Delete a duplicate declaration
 * DELETE /api/prises-en-charge/:id
 */
exports.deletePriseEnCharge = async (req, res) => {
  try {
    const { id } = req.params;

    console.log('🗑️  [PriseEnCharge] Deleting declaration:', id);

    // Check if declaration exists
    const declaration = await prisma.priseEnCharge.findUnique({
      where: { id },
    });

    if (!declaration) {
      return res.status(404).json({
        success: false,
        message: 'Declaration not found',
      });
    }

    // Delete the declaration
    await prisma.priseEnCharge.delete({
      where: { id },
    });

    console.log('✅ [PriseEnCharge] Deleted successfully:', id);

    res.status(200).json({
      success: true,
      message: 'Declaration deleted successfully',
      data: {
        id,
        nom: declaration.nom,
        prenom: declaration.prenom,
        email: declaration.email,
      },
    });
  } catch (error) {
    console.error('❌ [PriseEnCharge] Error deleting:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete declaration',
      error: error.message,
    });
  }
};
