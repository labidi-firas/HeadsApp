const bcrypt = require('bcryptjs');
const prisma = require('../config/database');
const { sendEventRegistrationCredentials } = require('../config/email');

/**
 * Event Registration Controller — all business logic inlined (no service layer)
 */

// ─── Helpers ─────────────────────────────────────────────────────────────────

function validateRegistrationData(data) {
  const { prenom, nom, email, phone, specialty, fonction, institution, motivation, requestedLaboratoryId } = data;
  const errors = [];

  if (!prenom || !prenom.trim()) {
    errors.push('First name is required');
  } else if (prenom.trim().length < 2) {
    errors.push('First name must contain at least 2 characters');
  } else if (prenom.trim().length > 50) {
    errors.push('First name cannot exceed 50 characters');
  } else if (!/^[a-zA-ZÀ-ÿ\s\-']+$/.test(prenom)) {
    errors.push("First name can only contain letters, spaces, hyphens or apostrophes");
  }

  if (!nom || !nom.trim()) {
    errors.push('Last name is required');
  } else if (nom.trim().length < 2) {
    errors.push('Last name must contain at least 2 characters');
  } else if (nom.trim().length > 50) {
    errors.push('Last name cannot exceed 50 characters');
  } else if (!/^[a-zA-ZÀ-ÿ\s\-']+$/.test(nom)) {
    errors.push("Last name can only contain letters, spaces, hyphens or apostrophes");
  }

  if (!email || !email.trim()) {
    errors.push('Email is required');
  } else if (email.length > 100) {
    errors.push('Email cannot exceed 100 characters');
  } else {
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(email)) errors.push('Invalid email format');
    if (/\s/.test(email)) errors.push('Email cannot contain spaces');
  }

  if (!phone || !phone.trim()) {
    errors.push('Phone number is required');
  } else {
    const cleanPhone = phone.replace(/[\s\-\(\)\.]/g, '');
    if (!/^\+?[0-9]{8,15}$/.test(cleanPhone)) {
      errors.push('Invalid phone format (8-15 digits, optional + prefix)');
    }
  }

  if (!specialty || !specialty.trim()) {
    errors.push('Specialty is required');
  } else if (specialty.trim().length < 3) {
    errors.push('Specialty must contain at least 3 characters');
  } else if (specialty.trim().length > 100) {
    errors.push('Specialty cannot exceed 100 characters');
  } else if (!/^[a-zA-ZÀ-ÿ\s\-,.'/()]+$/.test(specialty)) {
    errors.push('Specialty contains invalid characters');
  }

  if (!fonction || !fonction.trim()) {
    errors.push('Function/Position is required');
  } else if (fonction.trim().length < 2) {
    errors.push('Function must contain at least 2 characters');
  } else if (fonction.trim().length > 100) {
    errors.push('Function cannot exceed 100 characters');
  }

  if (!institution || !institution.trim()) {
    errors.push('Institution is required');
  } else if (institution.trim().length < 2) {
    errors.push('Institution must contain at least 2 characters');
  } else if (institution.trim().length > 150) {
    errors.push('Institution cannot exceed 150 characters');
  }

  // requestedLaboratoryId is optional - no validation needed

  if (motivation && motivation.trim()) {
    if (motivation.trim().length > 500) errors.push('Motivation cannot exceed 500 characters');
  }

  return { isValid: errors.length === 0, errors };
}

function generateRandomPassword() {
  const length = 12;
  const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*';
  let password = '';
  password += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[Math.floor(Math.random() * 26)];
  password += 'abcdefghijklmnopqrstuvwxyz'[Math.floor(Math.random() * 26)];
  password += '0123456789'[Math.floor(Math.random() * 10)];
  password += '!@#$%^&*'[Math.floor(Math.random() * 8)];
  for (let i = password.length; i < length; i++) {
    password += charset[Math.floor(Math.random() * charset.length)];
  }
  return password.split('').sort(() => Math.random() - 0.5).join('');
}

// ─── Handlers ─────────────────────────────────────────────────────────────────

/**
 * POST /api/events/:eventId/register
 * Register for an event (public)
 */
exports.registerForEvent = async (req, res) => {
  try {
    const { eventId } = req.params;
    const {
      prenom, nom, email, phone,
      specialty, fonction, institution, motivation,
      accountOption,
      requestedLaboratoryId,
    } = req.body;

    console.log('📝 [EventRegistrationController] Registration request for event:', eventId);

    const validation = validateRegistrationData(req.body);
    if (!validation.isValid) {
      return res.status(400).json({ success: false, message: validation.errors.join('. ') });
    }
    let userId = null;
    let generatedPassword = null;

    // Check if user is already authenticated (logged in)
    if (req.user && req.user.id) {
      userId = req.user.id;
      console.log('✅ [EventRegistrationController] User is authenticated, using userId:', userId);
    }

    // Option: Auto-create account (only if not already logged in)
    if (!userId && accountOption === 'auto') {
      console.log('🔄 [EventRegistrationController] Auto-creating account...');

      const existingUser = await prisma.user.findFirst({ where: { email } });

      if (existingUser) {
        console.log('⚠️ [EventRegistrationController] User already exists:', email);
        userId = existingUser.id;
      } else {
        generatedPassword = generateRandomPassword();
        const hashedPassword = await bcrypt.hash(generatedPassword, 10);

        const newUser = await prisma.user.create({
          data: {
            nom,
            prenom,
            email,
            password: hashedPassword,
            fonction,
            specialite: specialty,
            role: 'PARTICIPANT',
            statut: 'ACTIVE',
            isVerified: true,
          },
        });

        userId = newUser.id;
        console.log('✅ [EventRegistrationController] User created:', userId);

        await prisma.participant.create({
          data: { userId: newUser.id, fonction, organisation: institution || null },
        });

        console.log('✅ [EventRegistrationController] Participant record created');

        try {
          await sendEventRegistrationCredentials(email, `${prenom} ${nom}`, email, generatedPassword);
          console.log('✅ [EventRegistrationController] Credentials email sent');
        } catch (emailError) {
          console.error('⚠️ [EventRegistrationController] Failed to send credentials email:', emailError.message);
        }
      }
    }

    // Create event registration record
    const registration = await prisma.eventRegistration.create({
      data: {
        event: {
          connect: { id: eventId }
        },
        prenom,
        nom,
        email,
        phone: phone || null,
        specialty,
        fonction,
        institution: institution || null,
        motivation: motivation || null,
        accountOption,
        userId,
        status: 'pending',
        requestedLaboratoryId: requestedLaboratoryId || null,
        sponsorshipStatus: requestedLaboratoryId ? 'pending' : 'none',
      },
    });

    console.log('✅ [EventRegistrationController] Registration created:', registration.id);

    const message = requestedLaboratoryId
      ? 'Registration successful! Your sponsorship request has been sent to the laboratory.'
      : accountOption === 'auto'
        ? 'Registration successful! Check your email for login credentials.'
        : accountOption === 'manual'
          ? 'Registration saved! Please complete your account creation.'
          : 'Registration successful! You will receive a confirmation email.';

    res.status(201).json({
      success: true,
      message: 'Registration successful',
      data: {
        registration,
        accountCreated: accountOption === 'auto' && generatedPassword !== null,
        sponsorshipRequested: !!requestedLaboratoryId,
        message,
      },
    });
  } catch (error) {
    console.error('❌ [EventRegistrationController] Registration error:', error.message);
    res.status(400).json({ success: false, message: error.message });
  }
};

/**
 * GET /api/events/:eventId/registrations
 * Get all registrations for an event (authenticated)
 */
exports.getEventRegistrations = async (req, res) => {
  try {
    const { eventId } = req.params;

    const registrations = await prisma.eventRegistration.findMany({
      where: { eventId },
      orderBy: { createdAt: 'desc' },
    });

    res.status(200).json({ success: true, data: registrations });
  } catch (error) {
    console.error('❌ [EventRegistrationController] Get registrations error:', error.message);
    res.status(400).json({ success: false, message: error.message });
  }
};

/**
 * GET /api/events/my-registrations?email=...&userId=...
 * Get registrations by email or userId (public for email, authenticated for userId)
 */
exports.getMyRegistrations = async (req, res) => {
  try {
    const { email, userId } = req.query;

    if (!email && !userId) {
      return res.status(400).json({ success: false, message: 'Email or userId query parameter is required' });
    }

    // Build MongoDB query with aggregation to filter out null values
    const { ObjectId } = require('mongodb');
    const matchConditions = [];
    
    if (userId) {
      matchConditions.push({ userId: new ObjectId(userId) });
    }
    if (email) {
      matchConditions.push({ email: email });
    }

    // Use raw MongoDB aggregation to filter nulls at database level
    const registrations = await prisma.eventRegistration.aggregateRaw({
      pipeline: [
        {
          $match: {
            $and: [
              { $or: matchConditions },
              { prenom: { $ne: null } },
              { nom: { $ne: null } }
            ]
          }
        },
        { $sort: { createdAt: -1 } }
      ]
    });

    // Manually fetch event details for each registration
    const registrationsWithEvents = await Promise.all(
      registrations.map(async (reg) => {
        // Extract ObjectId string from MongoDB format
        const eventIdStr = reg.eventId?.$oid || reg.eventId;
        const userIdStr = reg.userId?.$oid || reg.userId;
        const labIdStr = reg.requestedLaboratoryId?.$oid || reg.requestedLaboratoryId;
        const regIdStr = reg._id?.$oid || reg._id;
        
        const event = await prisma.event.findUnique({
          where: { id: eventIdStr },
          select: {
            id: true,
            nom: true,
            dateDebut: true,
            dateFin: true,
            location: true,
            status: true,
          }
        });
        
        return {
          ...reg,
          id: regIdStr,
          userId: userIdStr || null,
          eventId: eventIdStr,
          requestedLaboratoryId: labIdStr || null,
          createdAt: reg.createdAt,
          updatedAt: reg.updatedAt,
          event
        };
      })
    );

    res.status(200).json({ success: true, data: registrationsWithEvents });
  } catch (error) {
    console.error('❌ [EventRegistrationController] Get user registrations error:', error.message);
    res.status(400).json({ success: false, message: error.message });
  }
};


