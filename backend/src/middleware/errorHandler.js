/**
 * Global error handling middleware
 */
const errorHandler = (err, req, res, next) => {
  console.error('❌ Error:', err);

  // Prisma error - Unique constraint violated
  if (err.code === 'P2002') {
    return res.status(400).json({
      success: false,
      message: 'This value already exists in the database',
      field: err.meta?.target,
    });
  }

  // Prisma error - Record not found
  if (err.code === 'P2025') {
    return res.status(404).json({
      success: false,
      message: 'Resource not found',
    });
  }

  // Prisma error - Invalid ID
  if (err.code === 'P2023') {
    return res.status(400).json({
      success: false,
      message: 'Invalid ID',
    });
  }

  // JWT validation error
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      message: 'Invalid token',
    });
  }

  // Expired token
  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      message: 'Token expired',
    });
  }

  // Default error
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

/**
 * Middleware pour gérer les routes non trouvées (404)
 */
const notFound = (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route non trouvée',
    path: req.originalUrl,
  });
};

module.exports = {
  errorHandler,
  notFound,
};
