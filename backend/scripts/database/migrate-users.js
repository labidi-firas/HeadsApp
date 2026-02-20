// Script de migration des utilisateurs vers le nouveau schéma
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function migrateUsers() {
  console.log('🔄 Début de la migration des utilisateurs...\n');

  try {
    // Récupérer tous les utilisateurs
    const users = await prisma.user.findMany();
    console.log(`📊 ${users.length} utilisateurs trouvés\n`);

    let migratedCount = 0;
    let skippedCount = 0;

    for (const user of users) {
      const updates = {};
      let needsUpdate = false;

      // 1. Migrer provider (si manquant, c'est un compte local)
      if (!user.provider) {
        updates.provider = 'local';
        needsUpdate = true;
        console.log(`  👤 ${user.email}: provider manquant → 'local'`);
      }

      // 2. Migrer emailVerified depuis isEmailVerified - FORCER la mise à jour
      if (user.isEmailVerified && !user.emailVerified) {
        // Forcer emailVerified = true si isEmailVerified était true
        updates.emailVerified = true;
        needsUpdate = true;
        console.log(`  ✉️  ${user.email}: emailVerified → true (depuis isEmailVerified)`);
      } else if (user.emailVerified === undefined || user.emailVerified === null) {
        // Utiliser isEmailVerified si existe, sinon true pour les anciens comptes
        updates.emailVerified = user.isEmailVerified !== undefined ? user.isEmailVerified : true;
        needsUpdate = true;
        console.log(`  ✉️  ${user.email}: emailVerified → ${updates.emailVerified}`);
      }

      // 3. Déterminer profileComplete - FORCER la mise à jour si fonction ET specialite existent
      if (user.fonction && user.specialite && !user.profileComplete) {
        // Si fonction ET specialite existent → profil complet
        updates.profileComplete = true;
        needsUpdate = true;
        console.log(`  📝 ${user.email}: profileComplete → true (fonction + specialite présents)`);
      } else if (user.profileComplete === undefined || user.profileComplete === null) {
        updates.profileComplete = !!(user.fonction && user.specialite);
        needsUpdate = true;
        console.log(`  📝 ${user.email}: profileComplete → ${updates.profileComplete}`);
      }

      // 4. Migrer createdAt depuis dateCreation
      if (!user.createdAt && user.dateCreation) {
        updates.createdAt = user.dateCreation;
        needsUpdate = true;
        console.log(`  📅 ${user.email}: createdAt depuis dateCreation`);
      }

      // Appliquer les mises à jour
      if (needsUpdate) {
        await prisma.user.update({
          where: { id: user.id },
          data: updates
        });
        migratedCount++;
        console.log(`  ✅ ${user.email} migré\n`);
      } else {
        skippedCount++;
        console.log(`  ⏭️  ${user.email} déjà à jour\n`);
      }
    }

    console.log('\n📊 Résumé de la migration:');
    console.log(`  ✅ ${migratedCount} utilisateur(s) migré(s)`);
    console.log(`  ⏭️  ${skippedCount} utilisateur(s) déjà à jour`);
    console.log(`  📊 Total: ${users.length} utilisateur(s)`);

    // Vérification finale
    const verif = await prisma.user.findMany({
      select: {
        email: true,
        provider: true,
        emailVerified: true,
        profileComplete: true,
        fonction: true,
        specialite: true
      }
    });

    console.log('\n🔍 Vérification post-migration:');
    verif.forEach(u => {
      const status = u.profileComplete ? '✅' : '⚠️';
      console.log(`  ${status} ${u.email}: provider=${u.provider}, emailVerified=${u.emailVerified}, profileComplete=${u.profileComplete}`);
    });

  } catch (error) {
    console.error('❌ Erreur lors de la migration:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Exécuter la migration
migrateUsers()
  .then(() => {
    console.log('\n✅ Migration terminée avec succès!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Échec de la migration:', error);
    process.exit(1);
  });
