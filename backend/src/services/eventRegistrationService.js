const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const prisma = require('../config/database');
const { sendEventRegistrationCredentials } = require('../config/email');

/**
 * Event Registration Service
 */
class EventRegistrationService {
  /**
   * Generate a random password
   */
  generateRandomPassword() {
    const length = 12;
    const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*';
    let password = '';
    
    // Ensure at least one of each type
    password += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[Math.floor(Math.random() * 26)]; // Uppercase
    password += 'abcdefghijklmnopqrstuvwxyz'[Math.floor(Math.random() * 26)]; // Lowercase
    password += '0123456789'[Math.floor(Math.random() * 10)]; // Digit
    password += '!@#$%^&*'[Math.floor(Math.random() * 8)]; // Special char
    
    // Fill the rest randomly
    for (let i = password.length; i < length; i++) {
      password += charset[Math.floor(Math.random() * charset.length)];
    }
    
    // Shuffle the password
    return password.split('').sort(() => Math.random() - 0.5).join('');
  }

  /**
   * Register for an event
   * @param {String} eventId - Event ID
   * @param {Object} registrationData - Registration data
   * @returns {Object} Registration result
   */
  async registerForEvent(eventId, registrationData) {
    const {
      firstName,
      lastName,
      email,
      phone,
      specialty,
      fonction,
      institution,
      motivation,
      accountOption, // 'auto', 'manual', 'skip'
    } = registrationData;

    console.log('📝 [EventRegistrationService] Processing registration with option:', accountOption);

    let userId = null;
    let generatedPassword = null;

    // Option 1: Auto-create account
    if (accountOption === 'auto') {
      console.log('🔄 [EventRegistrationService] Auto-creating account...');

      // Check if user already exists
      const existingUser = await prisma.user.findFirst({
        where: { email },
      });

      if (existingUser) {
        console.log('⚠️ [EventRegistrationService] User already exists:', email);
        userId = existingUser.id;
      } else {
        // Generate random password
        generatedPassword = this.generateRandomPassword();
        const hashedPassword = await bcrypt.hash(generatedPassword, 10);

        // Create user with PARTICIPANT role
        const newUser = await prisma.user.create({
          data: {
            nom: lastName,
            prenom: firstName,
            email,
            motDePasse: hashedPassword,
            fonction,
            specialite: specialty,
            role: 'PARTICIPANT',
            isActive: true,
            isEmailVerified: true, // Auto-verified
          },
        });

        userId = newUser.id;
        console.log('✅ [EventRegistrationService] User created:', userId);

        // Create Participant record
        await prisma.participant.create({
          data: {
            userId: newUser.id,
            fonction,
            organisation: institution || null,
          },
        });

        console.log('✅ [EventRegistrationService] Participant record created');

        // Send credentials email
        try {
          await sendEventRegistrationCredentials(
            email,
            `${firstName} ${lastName}`,
            email,
            generatedPassword
          );
          console.log('✅ [EventRegistrationService] Credentials email sent');
        } catch (emailError) {
          console.error('⚠️ [EventRegistrationService] Failed to send credentials email:', emailError.message);
          // Don't fail the registration if email fails
        }
      }
    }

    // Create event registration record
    const registration = await prisma.eventRegistration.create({
      data: {
        eventId,
        firstName,
        lastName,
        email,
        phone: phone || null,
        specialty,
        fonction,
        institution: institution || null,
        motivation: motivation || null,
        accountOption,
        userId,
        status: 'pending',
      },
    });

    console.log('✅ [EventRegistrationService] Event registration created:', registration.id);

    return {
      registration,
      accountCreated: accountOption === 'auto' && generatedPassword !== null,
      message: accountOption === 'auto' 
        ? 'Registration successful! Check your email for login credentials.'
        : accountOption === 'manual'
        ? 'Registration saved! Please complete your account creation.'
        : 'Registration successful! You will receive a confirmation email.',
    };
  }

  /**
   * Get all registrations for an event
   * @param {String} eventId - Event ID
   * @returns {Array} Registrations
   */
  async getEventRegistrations(eventId) {
    const registrations = await prisma.eventRegistration.findMany({
      where: { eventId },
      orderBy: { dateCreation: 'desc' },
    });

    return registrations;
  }

  /**
   * Get user's registrations by email
   * @param {String} email - User email
   * @returns {Array} Registrations
   */
  async getUserRegistrations(email) {
    const registrations = await prisma.eventRegistration.findMany({
      where: { email },
      orderBy: { dateCreation: 'desc' },
    });

    return registrations;
  }

  /**
   * Update registration status
   * @param {String} registrationId - Registration ID
   * @param {String} status - New status
   * @returns {Object} Updated registration
   */
  async updateRegistrationStatus(registrationId, status) {
    const registration = await prisma.eventRegistration.update({
      where: { id: registrationId },
      data: { status },
    });

    return registration;
  }
}

module.exports = new EventRegistrationService();
