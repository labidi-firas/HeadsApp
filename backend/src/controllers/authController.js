const authService = require('../services/authService');
const { generateToken } = require('../config/jwt');

/**
 * Authentication controller
 */
class AuthController {
  /**
   * Register a new user
   * POST /api/auth/register
   */
  async register(req, res) {
    try {
      console.log('📥 [AuthController] Data received in req.body:', JSON.stringify(req.body, null, 2));
      console.log('📥 [AuthController] Headers:', JSON.stringify(req.headers, null, 2));
      
      const result = await authService.register(req.body);
      
      console.log('✅ [AuthController] Registration successful for:', result.user.email);

      // Set HTTP-only cookie with token (if token is returned)
      if (result.token) {
        res.cookie('token', result.token, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
          maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
        });
      }
      
      res.status(201).json({
        success: true,
        message: 'Registration successful',
        data: result,
      });
    } catch (error) {
      console.error('❌ [AuthController] Registration error:', error.message);
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  /**
   * User login
   * POST /api/auth/login
   */
  async login(req, res) {
    try {
      const { email, motDePasse } = req.body;

      if (!email || !motDePasse) {
        return res.status(400).json({
          success: false,
          message: 'Email and password are required',
          field: 'both'
        });
      }

      const result = await authService.login(email, motDePasse);

      // Set HTTP-only cookie with token
      res.cookie('token', result.token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production', // HTTPS only in production
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      });

      res.status(200).json({
        success: true,
        message: 'Login successful',
        data: {
          user: result.user,
          token: result.token, // Still send in response for compatibility
        },
      });
    } catch (error) {
      let message = error.message;
      let field = 'general';
      let statusCode = 401;

      if (error.message === 'EMAIL_NOT_FOUND') {
        message = 'No account found with this email address';
        field = 'email';
      } else if (error.message === 'INVALID_PASSWORD') {
        message = 'Incorrect password';
        field = 'password';
      } else if (error.message === 'EMAIL_NOT_VERIFIED') {
        message = 'Please verify your email before logging in';
        field = 'email';
        statusCode = 403;
        return res.status(statusCode).json({
          success: false,
          message,
          field,
          requiresVerification: true,
        });
      }

      res.status(statusCode).json({
        success: false,
        message,
        field,
      });
    }
  }

  /**
   * Vérifier l'email avec code à 6 chiffres
   * POST /api/auth/verify-email
   */
  async verifyEmail(req, res) {
    try {
      const { email, code } = req.body;

      if (!email || !code) {
        return res.status(400).json({
          success: false,
          message: 'Email and verification code are required',
        });
      }

      const result = await authService.verifyEmail(email, code);

      // Set HTTP-only cookie with token
      res.cookie('token', result.token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      });

      res.status(200).json({
        success: true,
        message: result.message,
        data: {
          user: result.user,
          token: result.token, // Still send in response for compatibility
        },
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  /**
   * Renvoyer le code de vérification
   * POST /api/auth/resend-verification
   */
  async resendVerificationCode(req, res) {
    try {
      const { email } = req.body;

      if (!email) {
        return res.status(400).json({
          success: false,
          message: 'Email is required',
        });
      }

      const result = await authService.resendVerificationCode(email);

      res.status(200).json({
        success: true,
        message: result.message,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  /**
   * Obtenir le profil de l'utilisateur connecté
   * GET /api/auth/me
   */
  async getProfile(req, res) {
    try {
      const userId = req.user.id;
      const user = await authService.getProfile(userId);

      res.status(200).json({
        success: true,
        data: user,
      });
    } catch (error) {
      res.status(404).json({
        success: false,
        message: error.message,
      });
    }
  }

  /**
   * Update logged in user profile
   * PUT /api/auth/profile
   */
  async updateProfile(req, res) {
    try {
      const userId = req.user.id;
      const user = await authService.updateProfile(userId, req.body);

      res.status(200).json({
        success: true,
        message: 'Profile updated successfully',
        data: user,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  /**
   * Changer le mot de passe
   * PUT /api/auth/change-password
   */
  async changePassword(req, res) {
    try {
      const userId = req.user.id;
      const { ancienMotDePasse, nouveauMotDePasse } = req.body;

      if (!ancienMotDePasse || !nouveauMotDePasse) {
        return res.status(400).json({
          success: false,
          message: 'Ancien et nouveau mot de passe requis',
        });
      }

      if (nouveauMotDePasse.length < 6) {
        return res.status(400).json({
          success: false,
          message: 'Le nouveau mot de passe doit contenir au moins 6 caractères',
        });
      }

      const result = await authService.changePassword(userId, ancienMotDePasse, nouveauMotDePasse);

      res.status(200).json({
        success: true,
        message: result.message,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  /**
   * Déconnexion
   * POST /api/auth/logout
   */
  async logout(req, res) {
    try {
      const result = await authService.logout();

      res.status(200).json({
        success: true,
        message: result.message,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  /**
   * Demander réinitialisation mot de passe (Forgot Password)
   * POST /api/auth/forgot-password
   */
  async forgotPassword(req, res) {
    try {
      const { email } = req.body;

      if (!email) {
        return res.status(400).json({
          success: false,
          message: 'Email required',
        });
      }

      const result = await authService.forgotPassword(email);

      res.status(200).json({
        success: true,
        message: result.message,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  /**
   * Réinitialiser le mot de passe avec token
   * POST /api/auth/reset-password/:token
   */
  async resetPassword(req, res) {
    try {
      const { token } = req.params;
      const { motDePasse } = req.body;

      if (!motDePasse) {
        return res.status(400).json({
          success: false,
          message: 'New password required',
        });
      }

      if (motDePasse.length < 6) {
        return res.status(400).json({
          success: false,
          message: 'Password must be at least 6 characters',
        });
      }

      const result = await authService.resetPassword(token, motDePasse);

      res.status(200).json({
        success: true,
        message: result.message,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  /**
   * Vérifier validité token de réinitialisation
   * GET /api/auth/verify-reset-token/:token
   */
  async verifyResetToken(req, res) {
    try {
      const { token } = req.params;
      const isValid = await authService.verifyResetToken(token);

      if (!isValid) {
        return res.status(400).json({
          success: false,
          message: 'Invalid or expired token',
        });
      }

      res.status(200).json({
        success: true,
        valid: true,
        message: 'Valid token',
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  /**
   * Callback OAuth Success (Google/Facebook)
   * Génère un JWT et redirige vers le frontend
   */
  async oauthCallback(req, res) {
    try {
      if (!req.user) {
        return res.redirect(`${process.env.FRONTEND_URL}/login?error=auth_failed`);
      }

      // Générer un token JWT
      const token = generateToken({
        id: req.user.id,
        email: req.user.email,
        role: req.user.role,
      });

      // Remove password from response
      const { motDePasse, resetPasswordToken, resetPasswordExpires, ...userWithoutPassword } = req.user;

      // Redirect to frontend with token
      res.redirect(`${process.env.FRONTEND_URL}/auth/callback?token=${token}`);
    } catch (error) {
      console.error('❌ OAuth callback error:', error);
      res.redirect(`${process.env.FRONTEND_URL}/login?error=server_error`);
    }
  }

  /**
   * User logout
   * POST /api/auth/logout
   */
  async logout(req, res) {
    try {
      // Clear the HTTP-only cookie
      res.clearCookie('token', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
      });

      res.status(200).json({
        success: true,
        message: 'Logout successful',
      });
    } catch (error) {
      console.error('❌ [AuthController] Logout error:', error);
      res.status(500).json({
        success: false,
        message: 'Logout failed',
      });
    }
  }
}

module.exports = new AuthController();
