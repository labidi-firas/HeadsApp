const bcrypt = require('bcryptjs');
const prisma = require('./database');

/**
 * Admin account credentials
 * Change these values as needed
 */
const ADMIN_CREDENTIALS = {
  email: 'admin@headsapp.com',
  password: 'Admin@123!',
  nom: 'Admin',
  prenom: 'System',
  fonction: 'Administrateur Système',
  specialite: 'Administration',
};

/**
 * Create default admin account if it doesn't exist
 */
async function seedAdmin() {
  try {
    // Check if admin already exists
    const existingAdmin = await prisma.user.findFirst({
      where: {
        email: ADMIN_CREDENTIALS.email
      },
    });

    if (existingAdmin) {
      console.log('ℹ️  Admin account already exists:', ADMIN_CREDENTIALS.email);
      return existingAdmin;
    }

    // Hash the password
    const hashedPassword = await bcrypt.hash(ADMIN_CREDENTIALS.password, 10);

    // Create admin user
    const admin = await prisma.user.create({
      data: {
        email: ADMIN_CREDENTIALS.email,
        password: hashedPassword,
        nom: ADMIN_CREDENTIALS.nom,
        prenom: ADMIN_CREDENTIALS.prenom,
        fonction: ADMIN_CREDENTIALS.fonction,
        specialite: ADMIN_CREDENTIALS.specialite,
        role: 'ADMIN',
        statut: 'ACTIVE',
        isVerified: true, // Admin is pre-verified
      },
    });

    console.log('✅ Admin account created successfully!');
    console.log('╔══════════════════════════════════════════════════╗');
    console.log('║           ADMIN ACCOUNT CREDENTIALS              ║');
    console.log('╠══════════════════════════════════════════════════╣');
    console.log(`║  📧 Email:    ${ADMIN_CREDENTIALS.email.padEnd(32)}║`);
    console.log(`║  🔑 Password: ${ADMIN_CREDENTIALS.password.padEnd(32)}║`);
    console.log('╠══════════════════════════════════════════════════╣');
    console.log('║  ⚠️  Change the password after first login!      ║');
    console.log('╚══════════════════════════════════════════════════╝');

    return admin;
  } catch (error) {
    console.error('❌ Error creating admin account:', error.message);
    throw error;
  }
}

module.exports = { seedAdmin, ADMIN_CREDENTIALS };
