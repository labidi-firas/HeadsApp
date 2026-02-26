const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function createAllMissingLaboratoires() {
  try {
    // Find all LABORATORY users without a Laboratoire record
    const laboratoryUsers = await prisma.user.findMany({
      where: { role: 'LABORATORY' },
    });

    console.log(`\n📋 Found ${laboratoryUsers.length} LABORATORY users\n`);

    for (const user of laboratoryUsers) {
      // Check if laboratoire exists
      const existing = await prisma.laboratoire.findUnique({
        where: { userId: user.id },
      });

      if (existing) {
        console.log(`✅ ${user.email}: Already has Laboratoire (${existing.nomLaboratoire})`);
        continue;
      }

      // Create new Laboratoire record
      const laboratoire = await prisma.laboratoire.create({
        data: {
          userId: user.id,
          nomLaboratoire: `Laboratoire ${user.prenom} ${user.nom}`,
          contactEmail: user.email,
          telephone: user.phone || '',
          adresse: user.address || '',
        },
      });

      console.log(`✅ ${user.email}: Created Laboratoire (${laboratoire.nomLaboratoire})`);
      console.log(`   ID: ${laboratoire.id}`);
    }

    console.log(`\n✨ Done!`);

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createAllMissingLaboratoires();
