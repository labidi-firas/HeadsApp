const { body, validationResult } = require('express-validator');

/**
 * Middleware to validate validation results
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation errors',
      errors: errors.array(),
    });
  }
  next();
};

/**
 * Validation rules for registration
 */
const registerValidation = [
  body('nom')
    .trim()
    .notEmpty()
    .withMessage('Last name is required')
    .isLength({ min: 2, max: 50 })
    .withMessage('Last name must contain between 2 and 50 characters')
    .matches(/^[a-zA-ZÀ-ÿ\s-]+$/)
    .withMessage('Last name can only contain letters, spaces and hyphens'),
  
  body('prenom')
    .trim()
    .notEmpty()
    .withMessage('First name is required')
    .isLength({ min: 2, max: 50 })
    .withMessage('First name must contain between 2 and 50 characters')
    .matches(/^[a-zA-ZÀ-ÿ\s-]+$/)
    .withMessage('First name can only contain letters, spaces and hyphens'),
  
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Invalid email')
    .normalizeEmail()
    .isLength({ max: 100 })
    .withMessage('Email cannot exceed 100 characters'),
  
  body('motDePasse')
    .notEmpty()
    .withMessage('Password is required')
    .isLength({ min: 6, max: 100 })
    .withMessage('Password must contain between 6 and 100 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain at least one lowercase letter, one uppercase letter and one number'),
  
  body('cin')
    .optional()
    .trim()
    .isLength({ min: 5, max: 20 })
    .withMessage('CIN must contain between 5 and 20 characters')
    .matches(/^[A-Z0-9]+$/)
    .withMessage('CIN can only contain uppercase letters and numbers'),
  
  body('role')
    .notEmpty()
    .withMessage('Role is required')
    .isIn(['LABORATOIRE', 'PARTICIPANT', 'ADMINISTRATEUR'])
    .withMessage('Invalid role'),
  
  // Conditional validation for LABORATORY
  body('nomLaboratoire')
    .if(body('role').equals('LABORATOIRE'))
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Laboratory name must contain between 2 and 100 characters'),
  
  body('contactEmail')
    .if(body('role').equals('LABORATOIRE'))
    .optional()
    .isEmail()
    .withMessage('Invalid contact email'),
  
  validate,
];

/**
 * Validation rules for login
 */
const loginValidation = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Invalid email')
    .normalizeEmail(),
  
  body('motDePasse')
    .notEmpty()
    .withMessage('Password is required'),
  
  validate,
];

/**
 * Validation rules for profile update
 */
const updateProfileValidation = [
  body('nom')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Last name must contain between 2 and 50 characters'),
  
  body('prenom')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('First name must contain between 2 and 50 characters'),
  
  body('email')
    .optional()
    .trim()
    .isEmail()
    .withMessage('Invalid email')
    .normalizeEmail(),
  
  body('contactEmail')
    .optional()
    .isEmail()
    .withMessage('Invalid contact email'),
  
  validate,
];

/**
 * Validation rules for password change
 */
const changePasswordValidation = [
  body('ancienMotDePasse')
    .notEmpty()
    .withMessage('Old password is required'),
  
  body('nouveauMotDePasse')
    .notEmpty()
    .withMessage('New password is required')
    .isLength({ min: 6 })
    .withMessage('New password must contain at least 6 characters')
    .custom((value, { req }) => {
      if (value === req.body.ancienMotDePasse) {
        throw new Error('New password must be different from old password');
      }
      return true;
    }),
  
  validate,
];

/**
 * Validation rules for email verification
 */
const verifyEmailValidation = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Invalid email')
    .normalizeEmail(),
  
  body('code')
    .trim()
    .notEmpty()
    .withMessage('Verification code is required')
    .isLength({ min: 6, max: 6 })
    .withMessage('Code must contain exactly 6 digits')
    .isNumeric()
    .withMessage('Code can only contain numbers'),
  
  validate,
];

/**
 * Validation rules for resending verification code
 */
const resendVerificationValidation = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Invalid email')
    .normalizeEmail(),
  
  validate,
];

/**
 * Validation rules for forgot password
 */
const forgotPasswordValidation = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Invalid email')
    .normalizeEmail(),
  
  validate,
];

/**
 * Validation rules for reset password
 */
const resetPasswordValidation = [
  body('motDePasse')
    .notEmpty()
    .withMessage('Password is required')
    .isLength({ min: 8, max: 100 })
    .withMessage('Password must contain between 8 and 100 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain at least one lowercase letter, one uppercase letter and one number'),
  
  validate,
];

module.exports = {
  validate,
  registerValidation,
  loginValidation,
  updateProfileValidation,
  changePasswordValidation,
  verifyEmailValidation,
  resendVerificationValidation,
  forgotPasswordValidation,
  resetPasswordValidation,
};
