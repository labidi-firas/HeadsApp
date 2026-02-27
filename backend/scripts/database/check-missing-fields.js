const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkMissingFields() {
  try {
    console.log('🔍 Checking for records with missing fields...\n');

    const prisesEnCharge = await prisma.priseEnCharge.findMany({
      select: {
        id: true,
        prenom: true,
        nom: true,
        dateNaissance: true,
        carteIdentite: true,
        email: true,
        specialite: true,
      },
    });

    console.log(`📊 Total records: ${prisesEnCharge.length}\n`);

    // Find records with missing fields
    const missingDateNaissance = prisesEnCharge.filter(p => !p.dateNaissance);
    const missingCarteIdentite = prisesEnCharge.filter(p => !p.carteIdentite);
    const missingEmail = prisesEnCharge.filter(p => !p.email);

    if (missingDateNaissance.length > 0) {
      console.log(`⚠️  Records missing Date of Birth (${missingDateNaissance.length}):`);
      missingDateNaissance.forEach(p => {
        console.log(`   - ${p.prenom} ${p.nom} (ID: ${p.id})`);
      });
      console.log('');
    }

    if (missingCarteIdentite.length > 0) {
      console.log(`⚠️  Records missing ID Card (${missingCarteIdentite.length}):`);
      missingCarteIdentite.forEach(p => {
        console.log(`   - ${p.prenom} ${p.nom} (ID: ${p.id})`);
      });
      console.log('');
    }

    if (missingEmail.length > 0) {
      console.log(`⚠️  Records missing Email (${missingEmail.length}):`);
      missingEmail.forEach(p => {
        console.log(`   - ${p.prenom} ${p.nom} (ID: ${p.id})`);
      });
      console.log('');
    }

    if (missingDateNaissance.length === 0 && missingCarteIdentite.length === 0 && missingEmail.length === 0) {
      console.log('✅ All records have complete data!');
    } else {
      console.log('💡 Tip: Use the Edit button in the UI to update these records.');
    }

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkMissingFields();
