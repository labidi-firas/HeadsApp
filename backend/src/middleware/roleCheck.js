/**
 * Role verification middleware
 * Uses new role names: ADMIN, LABORATORY, PARTICIPANT
 */
const checkRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Access denied. Insufficient permissions' });
    }
    next();
  };
};

/**
 * authorizeRoles - Modern role authorization middleware
 * @param {Array<string>} roles - Array of allowed role names (e.g., ["ADMIN", "LABORATORY"])
 * @returns {Function} Express middleware function
 */
const authorizeRoles = (roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: "Access denied" });
    }
    next();
  };
};

const isAdmin = checkRole('ADMIN');
const isLaboratory = checkRole('LABORATORY');
const isParticipant = checkRole('PARTICIPANT');
const isLaboratoryOrAdmin = checkRole('LABORATORY', 'ADMIN');
const isParticipantOrAdmin = checkRole('PARTICIPANT', 'ADMIN');

module.exports = {
  checkRole,
  authorizeRoles,
  isAdmin,
  isLaboratory,
  isParticipant,
  isLaboratoryOrAdmin,
  isParticipantOrAdmin,
};
