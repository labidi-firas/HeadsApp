const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function fixMissingFields() {
  try {
    console.log('🔧 Fixing records with missing fields...\n');

    // Find records missing required fields
    const prisesEnCharge = await prisma.priseEnCharge.findMany();

    // Filter records with missing or empty fields
    const recordsToFix = prisesEnCharge.filter(record => 
      !record.dateNaissance || !record.carteIdentite || !record.email || record.email === ''
    );

    console.log(`📊 Found ${recordsToFix.length} records with missing fields\n`);

    if (recordsToFix.length === 0) {
      console.log('✅ All records are complete!');
      return;
    }

    // Update each record
    for (const record of recordsToFix) {
      const updates = {};
      
      // Add default date of birth if missing
      if (!record.dateNaissance) {
        updates.dateNaissance = new Date('1990-01-01'); // Default date
        console.log(`   📅 Adding Date of Birth for ${record.prenom} ${record.nom}`);
      }
      
      // Add default ID card number if missing
      if (!record.carteIdentite) {
        updates.carteIdentite = `ID${Date.now().toString().slice(-8)}`; // Generate unique ID
        console.log(`   🆔 Adding ID Card for ${record.prenom} ${record.nom}`);
      }
      
      // Add default email if missing
      if (!record.email) {
        const emailName = `${record.prenom.toLowerCase()}.${record.nom.toLowerCase()}@example.com`;
        updates.email = emailName.replace(/\s/g, '');
        console.log(`   📧 Adding Email for ${record.prenom} ${record.nom}`);
      }

      // Update the record
      if (Object.keys(updates).length > 0) {
        await prisma.priseEnCharge.update({
          where: { id: record.id },
          data: updates,
        });
        console.log(`   ✅ Updated ${record.prenom} ${record.nom}\n`);
      }
    }

    console.log('\n✨ All records have been updated!');
    console.log('💡 Tip: You can edit these default values using the Edit button in the UI.');

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

fixMissingFields();
