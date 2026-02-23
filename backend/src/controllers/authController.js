const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const prisma = require('../config/database');
const { generateTokenAndSetCookie, generateTokensAndSetCookies, REFRESH_TOKEN_EXPIRES_IN } = require('../config/jwt');
const { sendVerificationCode, sendPasswordResetEmail } = require('../config/email');
const axios = require('axios');

/**
 * Auth Controller — all business logic inlined
 */

// ─── Helpers ──────────────────────────────────────────────────────────────────

function generateVerificationCode() {
  // 6-digit numeric code
  return Math.floor(100000 + Math.random() * 900000);
}

function sanitizeUser(user) {
  const { password, verificationToken, resetPasswordToken, ...safe } = user;
  return safe;
}

// ─── FLOW A — Signup + email verification ────────────────────────────────────

/**
 * POST /api/auth/signup  (alias: /api/auth/register)
 */
exports.signup = async (req, res) => {
  try {
    const { nom, prenom, email, password, fonction, specialite } = req.body;

    if (!nom || !prenom || !email || !password) {
      return res.status(400).json({ success: false, message: 'nom, prenom, email and password are required' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ success: false, message: 'Invalid email format' });
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'An account with this email already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const code = generateVerificationCode();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    const user = await prisma.user.create({
      data: {
        nom,
        prenom,
        email,
        password: hashedPassword,
        fonction: fonction || null,
        specialite: specialite || null,
        role: 'PARTICIPANT',
        isVerified: false,
        verificationToken: code,
        verificationTokenExpiresAt: expiresAt,
        statut: 'ACTIVE',
      },
    });

    // Send verification code by email
    try {
      await sendVerificationCode(email, code.toString(), `${prenom} ${nom}`);
      console.log(`✅ Verification code sent to ${email}`);
    } catch (emailError) {
      console.error('❌ Email send error:', emailError);
      await prisma.user.delete({ where: { id: user.id } });
      return res.status(500).json({ success: false, message: 'Could not send verification email' });
    }

    res.status(201).json({
      success: true,
      message: 'A verification code has been sent to your email',
      data: { user: sanitizeUser(user) },
    });
  } catch (error) {
    console.error('❌ [AuthController] Signup error:', error.message);
    res.status(400).json({ success: false, message: error.message });
  }
};

// ─── FLOW A — Step 2: Verify email ───────────────────────────────────────────

/**
 * POST /api/auth/verify-email
 */
exports.verifyEmail = async (req, res) => {
  try {
    const { email, verificationCode } = req.body;

    if (!email || !verificationCode) {
      return res.status(400).json({ success: false, message: 'Email and verification code are required' });
    }

    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid verification code' });
    }

    if (user.verificationToken !== parseInt(verificationCode)) {
      return res.status(400).json({ success: false, message: 'Invalid verification code' });
    }

    if (!user.verificationTokenExpiresAt || new Date() > user.verificationTokenExpiresAt) {
      return res.status(400).json({ success: false, message: 'Verification code has expired' });
    }

    const updatedUser = await prisma.user.update({
      where: { email },
      data: {
        isVerified: true,
        verificationToken: null,
        verificationTokenExpiresAt: null,
      },
    });

    res.status(200).json({
      success: true,
      message: 'Email verified successfully',
      data: { user: sanitizeUser(updatedUser) },
    });
  } catch (error) {
    console.error('❌ [AuthController] Verify email error:', error.message);
    res.status(400).json({ success: false, message: error.message });
  }
};

/**
 * POST /api/auth/resend-verification
 */
exports.resendVerificationCode = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ success: false, message: 'Email is required' });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(400).json({ success: false, message: 'No account found with this email' });
    }
    if (user.isVerified) {
      return res.status(400).json({ success: false, message: 'Email already verified' });
    }

    const code = generateVerificationCode();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await prisma.user.update({
      where: { email },
      data: { verificationToken: code, verificationTokenExpiresAt: expiresAt },
    });

    await sendVerificationCode(email, code.toString(), `${user.prenom} ${user.nom}`);

    res.status(200).json({ success: true, message: 'Verification code resent' });
  } catch (error) {
    console.error('❌ [AuthController] Resend verification error:', error.message);
    res.status(400).json({ success: false, message: error.message });
  }
};

// ─── FLOW B — Login ───────────────────────────────────────────────────────────

/**
 * POST /api/auth/login
 */
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required' });
    }

    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    if (user.statut !== 'ACTIVE') {
      return res.status(403).json({ success: false, message: 'Account is inactive or banned' });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    if (!user.isVerified) {
      return res.status(403).json({
        success: false,
        message: 'Please verify your email before logging in',
        code: 'EMAIL_NOT_VERIFIED',
      });
    }

    // Generate both access and refresh tokens
    const { accessToken, refreshToken } = generateTokensAndSetCookies(res, user);

    // Hash and store refresh token in database
    const hashedRefreshToken = await bcrypt.hash(refreshToken, 10);
    const refreshTokenExpiresAt = new Date(Date.now() + (7 * 24 * 60 * 60 * 1000)); // 7 days

    // Update lastLogin and refresh token
    await prisma.user.update({
      where: { id: user.id },
      data: {
        lastLogin: new Date(),
        refreshToken: hashedRefreshToken,
        refreshTokenExpiresAt,
      },
    });

    // If user is LABORATORY, fetch the associated laboratoire
    if (user.role === 'LABORATORY') {
      const laboratoire = await prisma.laboratoire.findUnique({
        where: { userId: user.id },
        select: {
          id: true,
          nomLaboratoire: true,
          contactEmail: true,
          telephone: true,
          adresse: true,
        },
      });

      if (laboratoire) {
        user.laboratoireId = laboratoire.id;
        user.laboratoire = laboratoire;
      }
    }

    const token = accessToken;

    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: { user: sanitizeUser(user), token },
    });
  } catch (error) {
    console.error('❌ [AuthController] Login error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── Refresh Token ────────────────────────────────────────────────────────────

/**
 * POST /api/auth/refresh
 * Exchange refresh token for new access token
 */
exports.refresh = async (req, res) => {
  try {
    const { refreshToken } = req.cookies;

    if (!refreshToken) {
      return res.status(401).json({ success: false, message: 'Refresh token missing' });
    }

    // Find user with a refresh token that hasn't expired
    const users = await prisma.user.findMany({
      where: {
        refreshTokenExpiresAt: {
          gte: new Date(),
        },
      },
    });

    // Check which user has the matching refresh token
    let matchedUser = null;
    for (const user of users) {
      if (user.refreshToken) {
        const isValid = await bcrypt.compare(refreshToken, user.refreshToken);
        if (isValid) {
          matchedUser = user;
          break;
        }
      }
    }

    if (!matchedUser || matchedUser.statut !== 'ACTIVE') {
      return res.status(401).json({ success: false, message: 'Invalid or expired refresh token' });
    }

    // Generate new access and refresh token pair
    const { accessToken, refreshToken: newRefreshToken } = generateTokensAndSetCookies(res, matchedUser);

    // Hash and store new refresh token
    const hashedRefreshToken = await bcrypt.hash(newRefreshToken, 10);
    const refreshTokenExpiresAt = new Date(Date.now() + (7 * 24 * 60 * 60 * 1000)); // 7 days

    await prisma.user.update({
      where: { id: matchedUser.id },
      data: {
        refreshToken: hashedRefreshToken,
        refreshTokenExpiresAt,
      },
    });

    // If user is LABORATORY, fetch the associated laboratoire
    if (matchedUser.role === 'LABORATORY') {
      const laboratoire = await prisma.laboratoire.findUnique({
        where: { userId: matchedUser.id },
        select: {
          id: true,
          nomLaboratoire: true,
          contactEmail: true,
          telephone: true,
          adresse: true,
        },
      });

      if (laboratoire) {
        matchedUser.laboratoireId = laboratoire.id;
        matchedUser.laboratoire = laboratoire;
      }
    }

    res.status(200).json({
      success: true,
      message: 'Token refreshed successfully',
      data: { user: sanitizeUser(matchedUser), token: accessToken },
    });
  } catch (error) {
    console.error('❌ [AuthController] Refresh token error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── FLOW C — Complete Profile ────────────────────────────────────────────────

/**
 * POST /api/auth/complete-profile
 */
exports.completeProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const { fonction, specialite, phone, country, address, biographie, association } = req.body;

    if (!fonction || !specialite) {
      return res.status(400).json({ success: false, message: 'fonction and specialite are required' });
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        fonction,
        specialite,
        phone: phone || null,
        country: country || null,
        address: address || null,
        biographie: biographie || null,
        association: association || null,
      },
    });

    // If user is LABORATORY, fetch the associated laboratoire
    if (user.role === 'LABORATORY') {
      const laboratoire = await prisma.laboratoire.findUnique({
        where: { userId: user.id },
        select: {
          id: true,
          nomLaboratoire: true,
          contactEmail: true,
          telephone: true,
          adresse: true,
        },
      });

      if (laboratoire) {
        user.laboratoireId = laboratoire.id;
        user.laboratoire = laboratoire;
      }
    }

    const token = generateTokenAndSetCookie(res, user);

    res.status(200).json({
      success: true,
      message: 'Profile completed successfully',
      data: { user: sanitizeUser(user), token },
    });
  } catch (error) {
    console.error('❌ [AuthController] Complete profile error:', error.message);
    res.status(400).json({ success: false, message: error.message });
  }
};

// ─── Logout ───────────────────────────────────────────────────────────────────

/**
 * POST /api/auth/logout
 */
exports.logout = async (req, res) => {
  try {
    res.clearCookie('token');
    res.clearCookie('refreshToken');
    res.status(200).json({ success: true, message: 'Logged out successfully' });
  } catch (error) {
    console.error('❌ [AuthController] Logout error:', error.message);
    res.status(500).json({ success: false, message: 'Logout failed' });
  }
};

// ─── Password Reset ───────────────────────────────────────────────────────────

/**
 * POST /api/auth/forgot-password
 */
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ success: false, message: 'Email is required' });
    }

    const user = await prisma.user.findUnique({ where: { email } });

    // Always return same message for security
    if (!user) {
      return res.status(200).json({
        success: true,
        message: 'If this email exists, a reset link has been sent',
      });
    }

    // 6-char hex token, 10-minute expiry
    const resetToken = crypto.randomBytes(3).toString('hex').toUpperCase();
    const resetExpires = new Date(Date.now() + 10 * 60 * 1000);

    await prisma.user.update({
      where: { id: user.id },
      data: { resetPasswordToken: resetToken, resetPasswordExpiresAt: resetExpires },
    });

    await sendPasswordResetEmail(user.email, resetToken, user.prenom);

    res.status(200).json({
      success: true,
      message: 'If this email exists, a reset link has been sent',
    });
  } catch (error) {
    console.error('❌ [AuthController] Forgot password error:', error.message);
    res.status(500).json({ success: false, message: 'Error processing password reset request' });
  }
};

/**
 * POST /api/auth/reset-password
 */
exports.resetPassword = async (req, res) => {
  try {
    const { email, resetToken, newPassword } = req.body;

    if (!email || !resetToken || !newPassword) {
      return res.status(400).json({ success: false, message: 'email, resetToken and newPassword are required' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
    }

    const user = await prisma.user.findUnique({ where: { email } });

    if (!user || user.resetPasswordToken !== resetToken) {
      return res.status(400).json({ success: false, message: 'Invalid or expired token' });
    }

    if (!user.resetPasswordExpiresAt || user.resetPasswordExpiresAt < new Date()) {
      return res.status(400).json({ success: false, message: 'Invalid or expired token' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        resetPasswordToken: null,
        resetPasswordExpiresAt: null,
      },
    });

    res.status(200).json({ success: true, message: 'Password reset successfully' });
  } catch (error) {
    console.error('❌ [AuthController] Reset password error:', error.message);
    res.status(500).json({ success: false, message: 'Error resetting password' });
  }
};

/**
 * GET /api/auth/verify-reset-token/:token
 */
exports.verifyResetToken = async (req, res) => {
  try {
    const { token } = req.params;

    if (!token) {
      return res.status(400).json({ valid: false, message: 'Token missing' });
    }

    const user = await prisma.user.findFirst({
      where: {
        resetPasswordToken: token,
        resetPasswordExpiresAt: { gt: new Date() },
      },
    });

    if (!user) {
      return res.status(200).json({ valid: false, message: 'Invalid or expired token' });
    }

    return res.status(200).json({ valid: true });
  } catch (error) {
    console.error('❌ [AuthController] Verify reset token error:', error.message);
    return res.status(500).json({ valid: false, message: 'Server error' });
  }
};

// ─── OAuth Authentication ─────────────────────────────────────────────────────

/**
 * Handle OAuth authentication (Google, Facebook, etc.)
 * Used by oauthRoutes.js
 */
exports.oauthAuthentication = async ({ provider, providerId, email, fullName }) => {
  try {
    console.log(`🔍 [AuthController] Processing OAuth for ${email} (${provider})`);

    // 1. Find user by email
    let user = await prisma.user.findUnique({
      where: { email }
    });

    // 2. If user doesn't exist, create new user (Signup)
    if (!user) {
      // Split full name into first and last name
      const nameParts = fullName.split(' ');
      const prenom = nameParts[0] || 'User';
      const nom = nameParts.slice(1).join(' ') || 'User';

      user = await prisma.user.create({
        data: {
          email,
          prenom,
          nom,
          role: 'PARTICIPANT',
          isVerified: true, // OAuth is pre-verified
          statut: 'ACTIVE',
          password: '', // No password for OAuth users
        }
      });

      console.log(`✨ [AuthController] New user created via ${provider}: ${email}`);
    } else {
      console.log(`👋 [AuthController] Existing user logged in: ${email}`);

      // Update lastLogin and ensure isVerified is true (OAuth)
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          lastLogin: new Date(),
          isVerified: true, // OAuth login implicit verification
          verificationToken: null,
          verificationTokenExpiresAt: null
        }
      });
    }

    // 3. Check if profile is complete
    const isProfileComplete = !!(user.fonction && user.specialite);

    // 4. Generate token if profile is complete
    let token = null;
    if (isProfileComplete) {
      const mockRes = { cookie: () => {} };
      token = generateTokenAndSetCookie(mockRes, user);
    }

    return {
      user,
      token,
      requiresProfileCompletion: !isProfileComplete
    };
  } catch (error) {
    console.error('❌ [AuthController] OAuth authentication error:', error);
    throw error;
  }
};

// ─── GET Profile ──────────────────────────────────────────────────────────────

/**
 * GET /api/auth/profile
 * Get current user's profile (requires authentication)
 */
exports.getProfile = async (req, res) => {
  try {
    const userId = req.user.id;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        nom: true,
        prenom: true,
        email: true,
        phone: true,
        country: true,
        address: true,
        role: true,
        statut: true,
        biographie: true,
        specialite: true,
        fonction: true,
        association: true,
        isVerified: true,
        image: true,
        createdAt: true,
      },
    });

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // If user is LABORATORY, fetch the associated laboratoire
    if (user.role === 'LABORATORY') {
      const laboratoire = await prisma.laboratoire.findUnique({
        where: { userId: userId },
        select: {
          id: true,
          nomLaboratoire: true,
          contactEmail: true,
          telephone: true,
          adresse: true,
        },
      });

      if (laboratoire) {
        user.laboratoireId = laboratoire.id;
        user.laboratoire = laboratoire;
      }
    }

    res.json({ success: true, data: { user } });
  } catch (error) {
    console.error('❌ [AuthController] Get profile error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── UPDATE Profile ───────────────────────────────────────────────────────────

/**
 * PUT /api/auth/profile
 * Update current user's profile (requires authentication)
 */
exports.updateProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const {
      nom,
      prenom,
      phone,
      country,
      address,
      biographie,
      specialite,
      fonction,
      association,
      image,
    } = req.body;

    // Build update data object (only include fields that are provided)
    const updateData = {};
    if (nom !== undefined) updateData.nom = nom.trim();
    if (prenom !== undefined) updateData.prenom = prenom.trim();
    if (phone !== undefined) updateData.phone = phone.trim() || null;
    if (country !== undefined) updateData.country = country.trim() || null;
    if (address !== undefined) updateData.address = address.trim() || null;
    if (biographie !== undefined) updateData.biographie = biographie.trim() || null;
    if (specialite !== undefined) updateData.specialite = specialite.trim() || null;
    if (fonction !== undefined) updateData.fonction = fonction.trim() || null;
    if (association !== undefined) updateData.association = association.trim() || null;
    if (image !== undefined) updateData.image = image || null;

    // Validate required fields
    if (updateData.nom && updateData.nom.length < 2) {
      return res.status(400).json({ success: false, message: 'Last name must be at least 2 characters' });
    }
    if (updateData.prenom && updateData.prenom.length < 2) {
      return res.status(400).json({ success: false, message: 'First name must be at least 2 characters' });
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        nom: true,
        prenom: true,
        email: true,
        phone: true,
        country: true,
        address: true,
        role: true,
        statut: true,
        biographie: true,
        specialite: true,
        fonction: true,
        association: true,
        image: true,
        isVerified: true,
        createdAt: true,
      },
    });

    console.log(`✅ Profile updated for user: ${updatedUser.email}`);

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: { user: updatedUser },
    });
  } catch (error) {
    console.error('❌ [AuthController] Update profile error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ── AI Avatar generation ──────────────────────────────────────────────────────

exports.generateAvatar = async (req, res) => {
  try {
    const { imageBase64, mimeType } = req.body;

    if (!imageBase64) {
      return res.status(400).json({ success: false, message: 'Image data is required' });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'your_gemini_api_key_here') {
      return res.status(500).json({ success: false, message: 'Gemini API key not configured on server' });
    }

    const prompt =
      'Transform this photo into a clean, friendly cartoon flat-illustration avatar. ' +
      'Keep the person\'s distinctive features (hair color, hairstyle, face shape, skin tone, glasses if any). ' +
      'Style: modern flat design, vibrant solid colors, simple shapes, white background. ' +
      'Portrait crop, centered, no text, no watermarks.';

    const geminiRes = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp-image-generation:generateContent?key=${apiKey}`,
      {
        contents: [
          {
            parts: [
              { text: prompt },
              { inline_data: { mime_type: mimeType || 'image/jpeg', data: imageBase64 } },
            ],
          },
        ],
        generationConfig: { responseModalities: ['IMAGE', 'TEXT'] },
      },
      { headers: { 'Content-Type': 'application/json' }, timeout: 60000 }
    );

    const parts = geminiRes.data?.candidates?.[0]?.content?.parts || [];
    const imagePart = parts.find((p) => p.inline_data?.data);

    if (!imagePart) {
      return res.status(500).json({ success: false, message: 'Gemini did not return an image. Try a clearer photo.' });
    }

    return res.json({
      success: true,
      imageBase64: imagePart.inline_data.data,
      mimeType: imagePart.inline_data.mime_type || 'image/png',
    });
  } catch (error) {
    console.error('❌ [AuthController] generateAvatar error:', error?.response?.data || error.message);
    const msg = error?.response?.data?.error?.message || error.message || 'Failed to generate avatar';
    res.status(500).json({ success: false, message: msg });
  }
};
