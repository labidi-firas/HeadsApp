const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const prisma = require('../config/database');
const { generateToken } = require('../config/jwt');
const { sendPasswordResetEmail, sendPasswordChangedConfirmation, sendWelcomeEmail, sendVerificationCode, sendFailedLoginAlert } = require('../config/email');

/**
 * Authentication service
 */
class AuthService {
  /**
   * Register a new user
   * @param {Object} userData - User data
   * @returns {Object} Created user (without token - requires email verification)
   */
  async register(userData) {
    const { nom, prenom, email, motDePasse, role, fonction, specialite, ...extraData } = userData;

    // Check if email already exists
    const existingUser = await prisma.user.findFirst({
      where: { email },
    });

    if (existingUser) {
      throw new Error('A user with this email already exists');
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(motDePasse, 10);

    // Generate a 6-digit verification code
    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
    const verificationCodeExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Create user (unverified by default)
    const user = await prisma.user.create({
      data: {
        nom,
        prenom,
        email,
        motDePasse: hashedPassword,
        role,
        fonction,
        specialite,
        isActive: true,
        isEmailVerified: false,
        verificationCode,
        verificationCodeExpires,
      },
    });

    // Send verification code by email
    try {
      await sendVerificationCode(email, verificationCode, `${prenom} ${nom}`);
      console.log('✅ Verification code sent to:', email);
    } catch (emailError) {
      console.error('⚠️ Error sending verification code:', emailError.message);
      // Delete user if email fails
      await prisma.user.delete({ where: { id: user.id } });
      throw new Error('Unable to send verification email. Please try again.');
    }

    // Return user without password and without token
    const { motDePasse: _, verificationCode: __, ...userWithoutSensitiveData } = user;

    return {
      user: userWithoutSensitiveData,
      message: 'A verification code has been sent to your email',
      requiresVerification: true,
    };
  }

  /**
   * User login
   * @param {String} email - User email
   * @param {String} motDePasse - Password
   * @returns {Object} User with token
   */
  async login(email, motDePasse) {
    // Find user (without relations to avoid Prisma errors)
    const user = await prisma.user.findFirst({
      where: { email },
    });

    if (!user) {
      throw new Error('EMAIL_NOT_FOUND');
    }

    // Check if account is locked
    if (user.accountLockedUntil && user.accountLockedUntil > new Date()) {
      const minutesLeft = Math.ceil((user.accountLockedUntil - new Date()) / 60000);
      throw new Error(`Account temporarily locked due to multiple failed login attempts. Please try again in ${minutesLeft} minutes or reset your password.`);
    }

    // Check if account is active
    if (!user.isActive) {
      throw new Error('Account disabled. Please contact the administrator');
    }

    // Check if email is verified
    if (!user.isEmailVerified) {
      throw new Error('EMAIL_NOT_VERIFIED');
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(motDePasse, user.motDePasse);

    if (!isPasswordValid) {
      // Increment failed login attempts
      const newFailedAttempts = (user.failedLoginAttempts || 0) + 1;
      const updateData = {
        failedLoginAttempts: newFailedAttempts,
        lastFailedLogin: new Date(),
      };

      // Lock account after 5 failed attempts for 30 minutes
      if (newFailedAttempts >= 5) {
        updateData.accountLockedUntil = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes
      }

      // Update failed attempts count
      await prisma.user.update({
        where: { id: user.id },
        data: updateData,
      });

      // Send security alert email after 3 failed attempts
      if (newFailedAttempts === 3) {
        try {
          await sendFailedLoginAlert(
            user.email,
            `${user.prenom} ${user.nom}`,
            newFailedAttempts
          );
          console.log(`🔒 Security alert sent to ${user.email} after ${newFailedAttempts} failed attempts`);
        } catch (emailError) {
          console.error('❌ Failed to send security alert email:', emailError);
        }
      }

      // Provide feedback about remaining attempts
      const attemptsLeft = 5 - newFailedAttempts;
      if (newFailedAttempts >= 5) {
        throw new Error('ACCOUNT_LOCKED');
      } else if (newFailedAttempts >= 3) {
        throw new Error(`INVALID_PASSWORD_${attemptsLeft}_ATTEMPTS_LEFT`);
      } else {
        throw new Error('INVALID_PASSWORD');
      }
    }

    // Reset failed login attempts on successful login
    if (user.failedLoginAttempts > 0 || user.accountLockedUntil) {
      await prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginAttempts: 0,
          lastFailedLogin: null,
          accountLockedUntil: null,
        },
      });
    }

    // Generate JWT token
    const token = generateToken({
      id: user.id,
      email: user.email,
      role: user.role,
    });

    // Return user without password
    const { motDePasse: _, ...userWithoutPassword } = user;

    return {
      user: userWithoutPassword,
      token,
    };
  }

  /**
   * Verify 6-digit email code
   * @param {String} email - User email
   * @param {String} code - 6-digit code
   * @returns {Object} JWT token if successful
   */
  async verifyEmail(email, code) {
    // Find user
    const user = await prisma.user.findFirst({
      where: { email },
    });

    if (!user) {
      throw new Error('User not found');
    }

    // Check if already verified
    if (user.isEmailVerified) {
      throw new Error('Email already verified');
    }

    // Check if code is expired
    if (!user.verificationCodeExpires || user.verificationCodeExpires < new Date()) {
      throw new Error('Verification code expired');
    }

    // Verify code
    if (user.verificationCode !== code) {
      throw new Error('Invalid verification code');
    }

    // Mark email as verified and remove code
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        isEmailVerified: true,
        verificationCode: null,
        verificationCodeExpires: null,
      },
    });

    // Send welcome email
    try {
      await sendWelcomeEmail(email, `${user.prenom} ${user.nom}`, user.role);
      console.log('✅ Welcome email sent to:', email);
    } catch (emailError) {
      console.error('⚠️ Error sending welcome email:', emailError.message);
      // Don't block verification if email fails
    }

    // Generate JWT token
    const token = generateToken({
      id: updatedUser.id,
      email: updatedUser.email,
      role: updatedUser.role,
    });

    // Return user without password
    const { motDePasse: _, ...userWithoutPassword } = updatedUser;

    return {
      user: userWithoutPassword,
      token,
      message: 'Email verified successfully',
    };
  }

  /**
   * Resend verification code
   * @param {String} email - User email
   * @returns {Object} Success message
   */
  async resendVerificationCode(email) {
    // Find user
    const user = await prisma.user.findFirst({
      where: { email },
    });

    if (!user) {
      throw new Error('User not found');
    }

    // Check if already verified
    if (user.isEmailVerified) {
      throw new Error('Email already verified');
    }

    // Generate new code
    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
    const verificationCodeExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Update code
    await prisma.user.update({
      where: { id: user.id },
      data: {
        verificationCode,
        verificationCodeExpires,
      },
    });

    // Send new code
    try {
      await sendVerificationCode(email, verificationCode, `${user.prenom} ${user.nom}`);
      console.log('✅ New verification code sent to:', email);
    } catch (emailError) {
      console.error('⚠️ Error sending code:', emailError.message);
      throw new Error('Unable to send email. Please try again.');
    }

    return { message: 'A new verification code has been sent' };
  }

  /**
   * Obtenir le profil utilisateur par ID
   * @param {String} userId - ID de l'utilisateur
   * @returns {Object} Profil utilisateur
   */
  async getProfile(userId) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error('Utilisateur non trouvé');
    }

    // Retourner l'utilisateur sans le mot de passe
    const { motDePasse: _, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  /**
   * Modifier le profil utilisateur
   * @param {String} userId - ID de l'utilisateur
   * @param {Object} updateData - Données à mettre à jour
   * @returns {Object} Utilisateur mis à jour
   */
  async updateProfile(userId, updateData) {
    const { nom, prenom, email, ...extraData } = updateData;

    // Vérifier si l'email est déjà utilisé par un autre utilisateur
    if (email) {
      const existingUser = await prisma.user.findFirst({
        where: {
          email,
          id: { not: userId },
        },
      });

      if (existingUser) {
        throw new Error('Cet email est déjà utilisé');
      }
    }

    // Mettre à jour l'utilisateur de base
    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        ...(nom && { nom }),
        ...(prenom && { prenom }),
        ...(email && { email }),
      },
    });

    // Note: Relations laboratoire/organisateur/administrateur commentées dans le schéma
    // Pour éviter les transactions Prisma avec MongoDB
    
    // Recharger l'utilisateur mis à jour
    const updatedUser = await this.getProfile(userId);
    return updatedUser;
  }

  /**
   * Changer le mot de passe
   * @param {String} userId - ID de l'utilisateur
   * @param {String} ancienMotDePasse - Ancien mot de passe
   * @param {String} nouveauMotDePasse - Nouveau mot de passe
   * @returns {Object} Message de succès
   */
  async changePassword(userId, ancienMotDePasse, nouveauMotDePasse) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error('Utilisateur non trouvé');
    }

    // Vérifier l'ancien mot de passe
    const isPasswordValid = await bcrypt.compare(ancienMotDePasse, user.motDePasse);

    if (!isPasswordValid) {
      throw new Error('Ancien mot de passe incorrect');
    }

    // Hasher le nouveau mot de passe
    const hashedPassword = await bcrypt.hash(nouveauMotDePasse, 10);

    // Mettre à jour le mot de passe
    await prisma.user.update({
      where: { id: userId },
      data: { motDePasse: hashedPassword },
    });

    return { message: 'Mot de passe changé avec succès' };
  }

  /**
   * Déconnexion (optionnel - côté client principalement)
   * @returns {Object} Message de succès
   */
  async logout() {
    // La déconnexion est principalement gérée côté client (suppression du token)
    // Ici, on pourrait implémenter une blacklist de tokens si nécessaire
    return { message: 'Déconnexion réussie' };
  }

  /**
   * Demander une réinitialisation de mot de passe
   * @param {String} email - Email de l'utilisateur
   * @returns {Object} Message de succès
   */
  async forgotPassword(email) {
    // Trouver l'utilisateur
    const user = await prisma.user.findFirst({
      where: { email },
    });

    if (!user) {
      // Inform user that email doesn't exist in database
      throw new Error('No account found with this email address. Please check your email or create a new account.');
    }

    // Vérifier si l'utilisateur utilise OAuth
    if (user.authProvider && user.authProvider !== 'local') {
      throw new Error(`This account uses ${user.authProvider} authentication. Please sign in with ${user.authProvider}.`);
    }

    // Générer un token de réinitialisation
    const resetToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');

    // Expiration dans 1 heure
    const resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000);

    // Sauvegarder le token dans la base de données
    await prisma.user.update({
      where: { id: user.id },
      data: {
        resetPasswordToken: hashedToken,
        resetPasswordExpires,
      },
    });

    // Envoyer l'email
    try {
      await sendPasswordResetEmail(email, resetToken, `${user.prenom} ${user.nom}`);
      console.log(`✅ Email de réinitialisation envoyé à ${email}`);
    } catch (error) {
      console.error('❌ Erreur envoi email:', error);
      // Supprimer le token si l'envoi échoue
      await prisma.user.update({
        where: { id: user.id },
        data: {
          resetPasswordToken: null,
          resetPasswordExpires: null,
        },
      });
      throw new Error('Error sending email. Please try again.');
    }

    return { message: 'A reset email has been sent' };
  }

  /**
   * Réinitialiser le mot de passe avec le token
   * @param {String} token - Token de réinitialisation
   * @param {String} motDePasse - Nouveau mot de passe
   * @returns {Object} Message de succès
   */
  async resetPassword(token, motDePasse) {
    // Hasher le token reçu pour comparaison
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    // Trouver l'utilisateur avec ce token valide
    const user = await prisma.user.findFirst({
      where: {
        resetPasswordToken: hashedToken,
        resetPasswordExpires: {
          gte: new Date(), // Token non expiré
        },
      },
    });

    if (!user) {
      throw new Error('Invalid or expired reset token');
    }

    // Hasher le nouveau mot de passe
    const hashedPassword = await bcrypt.hash(motDePasse, 10);

    // Mettre à jour le mot de passe et supprimer le token
    await prisma.user.update({
      where: { id: user.id },
      data: {
        motDePasse: hashedPassword,
        resetPasswordToken: null,
        resetPasswordExpires: null,
      },
    });

    // Envoyer un email de confirmation
    try {
      await sendPasswordChangedConfirmation(user.email, `${user.prenom} ${user.nom}`);
    } catch (error) {
      console.error('❌ Erreur envoi email de confirmation:', error);
      // On ne lance pas d'erreur car le mot de passe a déjà été changé
    }

    return { message: 'Password reset successfully' };
  }

  /**
   * Vérifier la validité d'un token de réinitialisation
   * @param {String} token - Token de réinitialisation
   * @returns {Boolean} Token valide ou non
   */
  async verifyResetToken(token) {
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const user = await prisma.user.findFirst({
      where: {
        resetPasswordToken: hashedToken,
        resetPasswordExpires: {
          gte: new Date(),
        },
      },
    });

    return !!user;
  }
}

module.exports = new AuthService();
