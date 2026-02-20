const { verifyToken, extractToken } = require('../config/jwt');
const prisma = require('../config/database');

/**
 * Authenticate — verify JWT cookie or Bearer token, attach user to req
 */
const authenticate = async (req, res, next) => {
  try {
    let token = req.cookies?.token;
    if (!token) token = extractToken(req.headers.authorization);

    if (!token) {
      return res.status(401).json({ success: false, message: 'Authentication token missing' });
    }

    const decoded = verifyToken(token);

    const user = await prisma.user.findUnique({ where: { id: decoded.id } });

    if (!user) {
      return res.status(401).json({ success: false, message: 'User not found' });
    }

    if (user.statut !== 'ACTIVE') {
      return res.status(403).json({ success: false, message: 'Account is inactive or banned' });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Invalid or expired token' });
  }
};

/**
 * requireVerified — block access if email not verified
 */
const requireVerified = async (req, res, next) => {
  const user = req.user;

  if (!user) {
    return res.status(401).json({ success: false, message: 'Authentication required' });
  }

  if (!user.isVerified) {
    return res.status(403).json({
      success: false,
      message: 'Please verify your email before accessing this resource',
      code: 'EMAIL_NOT_VERIFIED',
    });
  }

  next();
};

/**
 * optionalAuthenticate — attach user if token present, don't fail if not
 */
const optionalAuthenticate = async (req, res, next) => {
  try {
    let token = req.cookies?.token;
    if (!token) token = extractToken(req.headers.authorization);

    if (token) {
      const decoded = verifyToken(token);
      const user = await prisma.user.findUnique({ where: { id: decoded.id } });
      if (user && user.statut === 'ACTIVE') {
        req.user = user;
      }
    }
    next();
  } catch {
    next();
  }
};

/**
 * isAdmin — allow only ADMIN role (use after authenticate)
 */
const isAdmin = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'Authentication required' });
  }
  if (req.user.role !== 'ADMIN') {
    return res.status(403).json({ success: false, message: 'Admin access required' });
  }
  next();
};

/**
 * isLaboratory — allow LABORATORY or ADMIN role (use after authenticate)
 */
const isLaboratory = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'Authentication required' });
  }
  if (req.user.role !== 'LABORATORY' && req.user.role !== 'ADMIN') {
    return res.status(403).json({ success: false, message: 'Laboratory access required' });
  }
  next();
};

module.exports = {
  authenticate,
  verifyToken: authenticate, // Alias for compatibility
  requireVerified,
  optionalAuthenticate,
  isAdmin,
  isLaboratory,
};
