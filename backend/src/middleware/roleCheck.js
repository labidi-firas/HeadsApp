/**
 * Role verification middleware
 * Checks if user has the required role
 */
const checkRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Insufficient permissions',
      });
    }

    next();
  };
};

/**
 * Middleware to check Laboratory role
 */
const isLaboratoire = checkRole('LABORATOIRE');

/**
 * Middleware pour vérifier le rôle Participant
 */
const isParticipant = checkRole('PARTICIPANT');

/**
 * Middleware pour vérifier le rôle Administrateur
 */
const isAdministrateur = checkRole('ADMINISTRATEUR');

/**
 * Middleware pour vérifier si l'utilisateur est Participant ou Administrateur
 */
const isParticipantOrAdmin = checkRole('PARTICIPANT', 'ADMINISTRATEUR');

/**
 * Middleware pour vérifier si l'utilisateur est Laboratoire ou Administrateur
 */
const isLaboratoireOrAdmin = checkRole('LABORATOIRE', 'ADMINISTRATEUR');

module.exports = {
  checkRole,
  isLaboratoire,
  isParticipant,
  isAdministrateur,
  isParticipantOrAdmin,
  isLaboratoireOrAdmin,
};
