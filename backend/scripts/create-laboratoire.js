const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function createLaboratoire() {
  try {
    // The user ID from the logs
    const userId = '699cee74dc6d47a94620c56e';
    
    // Get user details
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      console.log('❌ User not found');
      return;
    }

    console.log(`\n📋 User: ${user.prenom} ${user.nom} (${user.email})`);
    console.log(`   Role: ${user.role}`);

    // Check if laboratoire already exists
    const existing = await prisma.laboratoire.findUnique({
      where: { userId: userId },
    });

    if (existing) {
      console.log(`\n✅ Laboratoire already exists: ${existing.nomLaboratoire}`);
      console.log(`   ID: ${existing.id}`);
      return;
    }

    // Create new Laboratoire record
    const laboratoire = await prisma.laboratoire.create({
      data: {
        userId: userId,
        nomLaboratoire: `Laboratoire ${user.prenom} ${user.nom}`,
        contactEmail: user.email,
        telephone: user.phone || '',
        adresse: user.address || '',
      },
    });

    console.log(`\n✅ Created Laboratoire: ${laboratoire.nomLaboratoire}`);
    console.log(`   ID: ${laboratoire.id}`);
    console.log(`   User ID: ${laboratoire.userId}`);

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createLaboratoire();
