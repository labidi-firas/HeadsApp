const bcrypt = require('bcryptjs');
const prisma = require('../config/database');
const { sendAccountCreationCredentials } = require('../config/email');

/**
 * User Controller — all business logic inlined
 */

// ─── Helpers ──────────────────────────────────────────────────────────────────

function generatePassword(length = 12) {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*';
  let password = '';
  password += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[Math.floor(Math.random() * 26)];
  password += 'abcdefghijklmnopqrstuvwxyz'[Math.floor(Math.random() * 26)];
  password += '0123456789'[Math.floor(Math.random() * 10)];
  password += '!@#$%^&*'[Math.floor(Math.random() * 8)];
  for (let i = password.length; i < length; i++) {
    password += chars[Math.floor(Math.random() * chars.length)];
  }
  return password.split('').sort(() => Math.random() - 0.5).join('');
}

function sanitizeUser(user) {
  const { password, verificationToken, resetPasswordToken, ...safe } = user;
  return safe;
}

function parseCustomLaboratoryNote(note) {
  if (!note || !note.includes('Custom laboratory requested:')) return null;

  const payload = note.split('Custom laboratory requested:')[1]?.trim();
  if (!payload) return null;

  const [name = '', email = '', phone = ''] = payload.split('|').map((part) => part.trim());
  if (!name || !email) return null;

  return { name, email, phone };
}

// ─── GET /api/users ───────────────────────────────────────────────────────────

exports.getAllUsers = async (req, res) => {
  try {
    const {
      search, role, statut,
      limit = 50, offset = 0,
      sortBy = 'createdAt', sortOrder = 'desc',
    } = req.query;

    const where = {};

    if (search && search.trim()) {
      const s = search.trim();
      where.OR = [
        { nom: { contains: s, mode: 'insensitive' } },
        { prenom: { contains: s, mode: 'insensitive' } },
        { email: { contains: s, mode: 'insensitive' } },
        { fonction: { contains: s, mode: 'insensitive' } },
        { specialite: { contains: s, mode: 'insensitive' } },
      ];
    }
    if (role) where.role = role;
    if (statut) where.statut = statut;

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: {
          id: true, nom: true, prenom: true, email: true, phone: true,
          fonction: true, specialite: true, role: true,
          statut: true, isVerified: true, createdAt: true,
          labRole: true, supervisedLabId: true,
        },
        orderBy: { [sortBy]: sortOrder },
        take: parseInt(limit),
        skip: parseInt(offset),
      }),
      prisma.user.count({ where }),
    ]);

    // Attach laboratory info for LABORATORY users
    const usersWithDetails = await Promise.all(
      users.map(async (user) => {
        if (user.role === 'LABORATORY') {
          let lab = null;
          if (user.labRole === 'SUPERVISEUR' && user.supervisedLabId) {
            lab = await prisma.laboratoire.findUnique({
              where: { id: user.supervisedLabId },
              select: { id: true, nomLaboratoire: true, contactEmail: true, telephone: true, adresse: true, domain: true },
            });
          } else {
            lab = await prisma.laboratoire.findFirst({
              where: { userId: user.id },
              select: { id: true, nomLaboratoire: true, contactEmail: true, telephone: true, adresse: true, domain: true },
            });
          }
          return { ...user, laboratoire: lab, laboratoireId: lab?.id || null };
        }
        return user;
      })
    );

    res.status(200).json({
      success: true,
      data: {
        users: usersWithDetails,
        pagination: {
          total,
          limit: parseInt(limit),
          offset: parseInt(offset),
          hasMore: parseInt(offset) + users.length < total,
        },
      },
    });
  } catch (error) {
    console.error('Error getting users:', error);
    res.status(500).json({ success: false, message: 'Error retrieving users', error: error.message });
  }
};

// ─── GET /api/users/stats ─────────────────────────────────────────────────────

exports.getStats = async (req, res) => {
  try {
    const [totalUsers, activeUsers, laboratoryUsers, participantUsers, adminUsers, recentUsers] =
      await Promise.all([
        prisma.user.count(),
        prisma.user.count({ where: { statut: 'ACTIVE' } }),
        prisma.user.count({ where: { role: 'LABORATORY' } }),
        prisma.user.count({ where: { role: 'PARTICIPANT' } }),
        prisma.user.count({ where: { role: 'ADMIN' } }),
        prisma.user.count({
          where: { createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } },
        }),
      ]);

    res.status(200).json({
      success: true,
      data: {
        totalUsers,
        activeUsers,
        inactiveUsers: totalUsers - activeUsers,
        laboratoryUsers,
        participantUsers,
        adminUsers,
        recentUsers,
      },
    });
  } catch (error) {
    console.error('Error getting user stats:', error);
    res.status(500).json({ success: false, message: 'Error retrieving statistics', error: error.message });
  }
};

// ─── GET /api/users/external-laboratory-requests ────────────────────────────

exports.getExternalLaboratoryRequests = async (req, res) => {
  try {
    const registrations = await prisma.eventRegistration.findMany({
      where: {
        sponsorshipStatus: 'pending',
        requestedLaboratoryId: null,
        sponsorshipNote: { contains: 'Custom laboratory requested:' },
      },
      select: {
        id: true,
        prenom: true,
        nom: true,
        email: true,
        phone: true,
        specialty: true,
        fonction: true,
        institution: true,
        requestedAmount: true,
        sponsorshipNote: true,
        createdAt: true,
        eventId: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    const eventIds = [...new Set(registrations.map((r) => r.eventId).filter(Boolean))];
    const events = await prisma.event.findMany({
      where: { id: { in: eventIds } },
      select: { id: true, nom: true, dateDebut: true },
    });
    const eventMap = new Map(events.map((e) => [e.id, e]));

    const requests = registrations
      .map((registration) => {
        const customLab = parseCustomLaboratoryNote(registration.sponsorshipNote);
        if (!customLab) return null;

        const event = eventMap.get(registration.eventId);

        return {
          registrationId: registration.id,
          createdAt: registration.createdAt,
          requestedAmount: registration.requestedAmount,
          participant: {
            prenom: registration.prenom,
            nom: registration.nom,
            email: registration.email,
            phone: registration.phone,
            specialty: registration.specialty,
            fonction: registration.fonction,
            institution: registration.institution,
          },
          event: event
            ? {
              id: event.id,
              nom: event.nom,
              dateDebut: event.dateDebut,
            }
            : null,
          laboratory: customLab,
        };
      })
      .filter(Boolean);

    res.status(200).json({ success: true, data: requests });
  } catch (error) {
    console.error('Error getting external laboratory requests:', error);
    res.status(500).json({ success: false, message: 'Error retrieving external laboratory requests', error: error.message });
  }
};

// ─── POST /api/users/external-laboratory-requests/:registrationId/create-lab ─

exports.createLaboratoryFromExternalRequest = async (req, res) => {
  try {
    const { registrationId } = req.params;

    const registration = await prisma.eventRegistration.findUnique({
      where: { id: registrationId },
      select: {
        id: true,
        sponsorshipStatus: true,
        requestedLaboratoryId: true,
        sponsorshipNote: true,
      },
    });

    if (!registration) {
      return res.status(404).json({ success: false, message: 'Registration request not found' });
    }

    if (registration.requestedLaboratoryId) {
      return res.status(400).json({ success: false, message: 'This request is already linked to a laboratory account' });
    }

    const customLab = parseCustomLaboratoryNote(registration.sponsorshipNote);
    if (!customLab) {
      return res.status(400).json({ success: false, message: 'No valid custom laboratory information found in this request' });
    }

    const existingUser = await prisma.user.findFirst({ where: { email: customLab.email.toLowerCase() } });

    let laboratoryId;
    let emailSent = false;

    if (existingUser) {
      if (existingUser.role !== 'LABORATORY') {
        return res.status(400).json({ success: false, message: 'Email already exists for a non-laboratory user' });
      }

      const existingLab = await prisma.laboratoire.findFirst({ where: { userId: existingUser.id } });
      if (!existingLab) {
        return res.status(400).json({ success: false, message: 'Laboratory user exists but profile is missing. Please edit the user manually.' });
      }

      laboratoryId = existingLab.id;
    } else {
      const generatedPassword = generatePassword();
      const hashedPassword = await bcrypt.hash(generatedPassword, 10);

      const baseName = customLab.name.trim();
      const [prenomGuess, ...rest] = baseName.split(/\s+/);
      const nomGuess = rest.join(' ').trim() || 'Laboratory';

      const newUser = await prisma.user.create({
        data: {
          nom: nomGuess,
          prenom: prenomGuess || 'Lab',
          email: customLab.email.toLowerCase().trim(),
          password: hashedPassword,
          role: 'LABORATORY',
          statut: 'ACTIVE',
          isVerified: true,
          phone: customLab.phone || null,
          fonction: 'Laboratory Contact',
        },
      });

      const lab = await prisma.laboratoire.create({
        data: {
          userId: newUser.id,
          nomLaboratoire: customLab.name,
          contactEmail: customLab.email.toLowerCase().trim(),
          telephone: customLab.phone || null,
        },
      });

      laboratoryId = lab.id;

      try {
        await sendAccountCreationCredentials(newUser.email, customLab.name, generatedPassword, 'LABORATORY');
        emailSent = true;
      } catch (emailError) {
        console.error('Error sending created laboratory credentials email:', emailError.message);
      }
    }

    await prisma.eventRegistration.update({
      where: { id: registrationId },
      data: {
        requestedLaboratoryId: laboratoryId,
        sponsorshipNote: `${registration.sponsorshipNote || ''} | Linked laboratoryId: ${laboratoryId}`.trim(),
      },
    });

    res.status(200).json({
      success: true,
      data: {
        laboratoryId,
        emailSent,
      },
      message: emailSent
        ? 'Laboratory account created and linked. Credentials sent by email.'
        : 'Laboratory account linked. If newly created, credential email could not be sent.',
    });
  } catch (error) {
    console.error('Error creating laboratory from external request:', error);
    res.status(500).json({ success: false, message: 'Error creating laboratory from request', error: error.message });
  }
};

// ─── GET /api/users/laboratories/public ──────────────────────────────────────

exports.getPublicLaboratories = async (req, res) => {
  try {
    console.log('🔍 [UserController] Fetching public laboratories...');
    const users = await prisma.user.findMany({
      where: { role: 'LABORATORY' },
      select: { id: true, nom: true, prenom: true, statut: true },
      orderBy: { nom: 'asc' },
    });

    console.log(`🔍 [UserController] Found ${users.length} total laboratory users in DB`);

    // Filter by ACTIVE status manually for logging
    const activeUsers = users.filter(u => u.statut === 'ACTIVE');
    console.log(`🔍 [UserController] ${activeUsers.length} laboratory users are ACTIVE`);

    const laboratories = await Promise.all(
      activeUsers.map(async (user) => {
        const labDetails = await prisma.laboratoire.findUnique({
          where: { userId: user.id },
          select: { nomLaboratoire: true },
        });
        return {
          id: user.id,
          name: labDetails?.nomLaboratoire || `${user.prenom} ${user.nom}`,
        };
      })
    );

    console.log(`✅ [UserController] Returning ${laboratories.length} laboratories`);
    res.status(200).json({ success: true, data: laboratories });
  } catch (error) {
    console.error('❌ [UserController] Error getting public laboratories:', error);
    res.status(500).json({ success: false, message: 'Error retrieving laboratories', error: error.message });
  }
};

// ─── GET /api/users/:id ───────────────────────────────────────────────────────

exports.getUserById = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.params.id },
      select: {
        id: true, nom: true, prenom: true, email: true, phone: true,
        fonction: true, specialite: true, role: true,
        statut: true, isVerified: true, createdAt: true,
        country: true, address: true, biographie: true, association: true,
      },
    });

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (user.role === 'LABORATORY') {
      const lab = await prisma.laboratoire.findFirst({ where: { userId: user.id } });
      user.laboratoire = lab;
    }

    res.status(200).json({ success: true, data: user });
  } catch (error) {
    console.error('Error getting user:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── POST /api/users ──────────────────────────────────────────────────────────

exports.createUser = async (req, res) => {
  try {
    const {
      nom, prenom, email, phone, fonction, specialite, role,
      nomLaboratoire, contactEmail, telephone, adresse, domain,
      customPassword,
    } = req.body;

    if (!nom || !prenom || !email || !role) {
      return res.status(400).json({ success: false, message: 'nom, prenom, email and role are required' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ success: false, message: 'Invalid email format' });
    }

    const existingUser = await prisma.user.findFirst({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'Email already exists' });
    }

    const validRoles = ['LABORATORY', 'PARTICIPANT', 'ADMIN'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid role. Must be LABORATORY, PARTICIPANT or ADMIN' });
    }

    if (role === 'LABORATORY' && !nomLaboratoire) {
      return res.status(400).json({ success: false, message: 'Laboratory name is required for LABORATORY role' });
    }

    const plainPassword = customPassword || generatePassword();
    const hashedPassword = await bcrypt.hash(plainPassword, 10);

    const user = await prisma.user.create({
      data: {
        nom: nom.trim(),
        prenom: prenom.trim(),
        email: email.toLowerCase().trim(),
        password: hashedPassword,
        phone: phone?.trim() || null,
        fonction: fonction?.trim() || null,
        specialite: specialite?.trim() || null,
        role,
        statut: 'ACTIVE',
        isVerified: true, // Admin-created accounts are pre-verified
      },
    });

    if (role === 'LABORATORY') {
      await prisma.laboratoire.create({
        data: {
          userId: user.id,
          nomLaboratoire: nomLaboratoire.trim(),
          contactEmail: contactEmail || email,
          telephone: telephone?.trim() || null,
          adresse: adresse?.trim() || null,
          domain: domain ? (domain.startsWith('@') ? domain.toLowerCase().trim() : '@' + domain.toLowerCase().trim()) : null,
        },
      });
      // Mark as delegué
      await prisma.user.update({ where: { id: user.id }, data: { labRole: 'DELEGUE' } });
    }

    let emailSent = false;
    try {
      await sendAccountCreationCredentials(user.email, `${user.prenom} ${user.nom}`, plainPassword, user.role);
      emailSent = true;
      console.log(`✅ Account creation email sent to ${user.email}`);
    } catch (emailError) {
      console.error('❌ Email error:', emailError);
    }

    res.status(201).json({
      success: true,
      data: {
        user: sanitizeUser(user),
        emailSent,
        message: emailSent
          ? 'User created successfully. Credentials sent by email.'
          : 'User created successfully, but email could not be sent.',
      },
    });
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(400).json({ success: false, message: error.message });
  }
};

// ─── PUT /api/users/:id ───────────────────────────────────────────────────────

exports.updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      nom, prenom, phone, fonction, specialite, statut, role,
      country, address, biographie, association,
      nomLaboratoire, contactEmail, telephone, adresse,
    } = req.body;

    const existingUser = await prisma.user.findUnique({ where: { id } });
    if (!existingUser) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Prevent deactivating the last admin
    if (statut === 'INACTIVE' && existingUser.role === 'ADMIN') {
      const adminCount = await prisma.user.count({ where: { role: 'ADMIN', statut: 'ACTIVE' } });
      if (adminCount <= 1) {
        return res.status(400).json({ success: false, message: 'Cannot deactivate the last admin account' });
      }
    }

    const userUpdateData = {};
    if (nom !== undefined) userUpdateData.nom = nom.trim();
    if (prenom !== undefined) userUpdateData.prenom = prenom.trim();
    if (phone !== undefined) userUpdateData.phone = phone?.trim() || null;
    if (fonction !== undefined) userUpdateData.fonction = fonction?.trim() || null;
    if (specialite !== undefined) userUpdateData.specialite = specialite?.trim() || null;
    if (statut !== undefined) userUpdateData.statut = statut;
    if (country !== undefined) userUpdateData.country = country?.trim() || null;
    if (address !== undefined) userUpdateData.address = address?.trim() || null;
    if (biographie !== undefined) userUpdateData.biographie = biographie?.trim() || null;
    if (association !== undefined) userUpdateData.association = association?.trim() || null;
    if (role !== undefined) {
      const validRoles = ['LABORATORY', 'PARTICIPANT', 'ADMIN'];
      if (!validRoles.includes(role)) {
        return res.status(400).json({ success: false, message: 'Invalid role' });
      }
      userUpdateData.role = role;
    }

    const updatedUser = await prisma.user.update({ where: { id }, data: userUpdateData });

    // Update laboratory profile if applicable
    if (existingUser.role === 'LABORATORY' || role === 'LABORATORY') {
      const labData = {};
      if (nomLaboratoire !== undefined) labData.nomLaboratoire = nomLaboratoire.trim();
      if (contactEmail !== undefined) labData.contactEmail = contactEmail;
      if (telephone !== undefined) labData.telephone = telephone?.trim() || null;
      if (adresse !== undefined) labData.adresse = adresse?.trim() || null;

      if (Object.keys(labData).length > 0) {
        const existingLab = await prisma.laboratoire.findFirst({ where: { userId: id } });
        if (existingLab) {
          await prisma.laboratoire.update({ where: { id: existingLab.id }, data: labData });
        } else if (role === 'LABORATORY' && nomLaboratoire) {
          await prisma.laboratoire.create({
            data: { userId: id, nomLaboratoire, contactEmail: contactEmail || updatedUser.email, telephone, adresse },
          });
        }
      }
    }

    console.log('✅ User updated:', updatedUser.email);
    res.status(200).json({ success: true, data: sanitizeUser(updatedUser), message: 'User updated successfully' });
  } catch (error) {
    console.error('Error updating user:', error);
    res.status(400).json({ success: false, message: error.message });
  }
};

// ─── DELETE /api/users/:id ────────────────────────────────────────────────────

exports.deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (user.role === 'ADMIN') {
      return res.status(400).json({ success: false, message: 'Cannot delete admin accounts' });
    }

    // Soft delete — set statut to INACTIVE
    await prisma.user.update({ where: { id }, data: { statut: 'INACTIVE' } });

    res.status(200).json({ success: true, message: 'User deactivated successfully' });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(400).json({ success: false, message: error.message });
  }
};

// ─── POST /api/users/:id/reset-password ──────────────────────────────────────

exports.resetPassword = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const newPassword = generatePassword();
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await prisma.user.update({ where: { id }, data: { password: hashedPassword } });

    console.log(`✅ Password reset for ${user.email}`);

    try {
      await sendAccountCreationCredentials(user.email, `${user.prenom} ${user.nom}`, newPassword, user.role);
      console.log(`✅ Email sent to ${user.email}`);
    } catch (emailError) {
      console.error('❌ Email sending failed:', emailError.message);
      return res.status(500).json({
        success: false,
        message: 'Password reset but email could not be sent. Check SMTP configuration.',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Password reset successfully. New credentials sent by email.',
    });
  } catch (error) {
    console.error('Error resetting password:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── POST /api/users/team-member ────────────────────────────────────────────
// Delegué creates a supervisor account under the same laboratory.
exports.createTeamMember = async (req, res) => {
  try {
    const requestingUser = req.user; // injected by verifyToken

    // Only DELEGUE lab users may create team members
    if (requestingUser.role !== 'LABORATORY' || requestingUser.labRole === 'SUPERVISEUR') {
      return res.status(403).json({ success: false, message: 'Only the laboratory delegué can create team members' });
    }

    // Find the delegué's laboratory
    const lab = await prisma.laboratoire.findUnique({ where: { userId: requestingUser.id } });
    if (!lab) {
      return res.status(404).json({ success: false, message: 'Laboratory profile not found' });
    }

    const { nom, prenom, email } = req.body;
    if (!nom || !prenom || !email) {
      return res.status(400).json({ success: false, message: 'nom, prenom and email are required' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ success: false, message: 'Invalid email format' });
    }

    // Enforce domain restriction
    if (lab.domain) {
      const expectedDomain = lab.domain.toLowerCase();
      if (!email.toLowerCase().endsWith(expectedDomain)) {
        return res.status(400).json({
          success: false,
          message: `Email must use the laboratory domain ${expectedDomain}`,
        });
      }
    }

    const existing = await prisma.user.findFirst({ where: { email: email.toLowerCase() } });
    if (existing) {
      return res.status(400).json({ success: false, message: 'An account with this email already exists' });
    }

    const plainPassword = generatePassword();
    const hashedPassword = await bcrypt.hash(plainPassword, 10);

    const supervisor = await prisma.user.create({
      data: {
        nom: nom.trim(),
        prenom: prenom.trim(),
        email: email.toLowerCase().trim(),
        password: hashedPassword,
        role: 'LABORATORY',
        labRole: 'SUPERVISEUR',
        supervisedLabId: lab.id,
        statut: 'ACTIVE',
        isVerified: true,
      },
    });

    let emailSent = false;
    try {
      await sendAccountCreationCredentials(supervisor.email, `${supervisor.prenom} ${supervisor.nom}`, plainPassword, 'SUPERVISEUR');
      emailSent = true;
    } catch (emailError) {
      console.error('❌ Team member email error:', emailError);
    }

    res.status(201).json({
      success: true,
      message: emailSent
        ? 'Team member account created. Credentials sent by email.'
        : 'Account created but email could not be sent.',
      data: {
        id: supervisor.id,
        nom: supervisor.nom,
        prenom: supervisor.prenom,
        email: supervisor.email,
        labRole: supervisor.labRole,
        laboratoireId: lab.id,
        emailSent,
      },
    });
  } catch (error) {
    console.error('Error creating team member:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── GET /api/users/team-members ────────────────────────────────────────────
// Delegué lists supervisors under their laboratory.
exports.getTeamMembers = async (req, res) => {
  try {
    const requestingUser = req.user;
    if (requestingUser.role !== 'LABORATORY' || requestingUser.labRole === 'SUPERVISEUR') {
      return res.status(403).json({ success: false, message: 'Only the laboratory delegué can view team members' });
    }
    const lab = await prisma.laboratoire.findUnique({ where: { userId: requestingUser.id } });
    if (!lab) return res.status(404).json({ success: false, message: 'Laboratory not found' });

    const members = await prisma.user.findMany({
      where: { supervisedLabId: lab.id, role: 'LABORATORY' },
      select: { id: true, nom: true, prenom: true, email: true, labRole: true, statut: true, createdAt: true, lastLogin: true },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ success: true, data: members });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── DELETE /api/users/team-member/:id ───────────────────────────────────────
exports.deleteTeamMember = async (req, res) => {
  try {
    const requestingUser = req.user;
    if (requestingUser.role !== 'LABORATORY' || requestingUser.labRole === 'SUPERVISEUR') {
      return res.status(403).json({ success: false, message: 'Only the laboratory delegué can remove team members' });
    }
    const lab = await prisma.laboratoire.findUnique({ where: { userId: requestingUser.id } });
    if (!lab) return res.status(404).json({ success: false, message: 'Laboratory not found' });

    const member = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!member || member.supervisedLabId !== lab.id) {
      return res.status(404).json({ success: false, message: 'Team member not found' });
    }

    await prisma.user.delete({ where: { id: req.params.id } });
    res.json({ success: true, message: 'Team member removed' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
