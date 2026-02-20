const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient({
  log: process.env.PRISMA_LOG ? process.env.PRISMA_LOG.split(',') : ['warn', 'error'],
});

// ─── Role-based integrity middleware ─────────────────────────────────────────
// Enforces field-level rules based on user role on create/update
prisma.$use(async (params, next) => {
  const { model, action, args } = params;

  // Enforce integrity for User model on create or update actions
  if (model === 'User' && (action === 'create' || action === 'update')) {
    const userRole = args.data?.role || args.where?.role;
    const userId = args.where?.id || args.data?.id;

    // Fetch existing user if updating
    let existingUser = null;
    if (userId) {
      existingUser = await prisma.user.findUnique({
        where: { id: userId },
      });
    }

    // General checks for updating role
    if (args.data?.role) {
      if (existingUser && existingUser.role !== 'ADMIN') {
        throw new Error('Only admins can change user roles.');
      }

      if (existingUser && existingUser.role !== 'ADMIN' && args.data.role === 'ADMIN') {
        throw new Error('Non-admin users cannot set themselves as admin.');
      }
    }

    // Only PARTICIPANT can set statutInscription
    if (args.data?.statutInscription !== undefined) {
      const targetRole = userRole || existingUser?.role;
      if (targetRole !== 'PARTICIPANT') {
        throw new Error('Only participants can set statutInscription.');
      }

      if (existingUser && existingUser.role !== 'PARTICIPANT') {
        throw new Error('Only participants can update statutInscription.');
      }
    }

    // Profile fields: biographie, specialite, fonction, association
    // These are allowed for all roles to update their own profile
    // No restriction needed for these fields in this application context
  }

  return next(params);
});

// ─── Connection ───────────────────────────────────────────────────────────────
prisma.$connect()
  .then(() => {
    console.log('✅ MongoDB connection established successfully via Prisma');
  })
  .catch((error) => {
    console.error('❌ MongoDB connection error:', error.message);
  });

process.on('beforeExit', async () => {
  await prisma.$disconnect();
  console.log('🔌 Disconnected from MongoDB');
});

module.exports = prisma;
