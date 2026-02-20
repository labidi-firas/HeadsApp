const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

(async () => {
  try {
    console.log('\n🔄 Correction de emailVerified pour les comptes locaux avec profil complet...\n');
    
    // Récupérer tous les utilisateurs locaux avec profil complet mais emailVerified=false
    const users = await prisma.user.findMany({
      where: {
        provider: 'local',
        profileComplete: true,
        emailVerified: false
      }
    });
    
    console.log(`📊 ${users.length} utilisateur(s) trouvé(s) avec profileComplete=true mais emailVerified=false\n`);
    
    let updated = 0;
    for (const user of users) {
      await prisma.user.update({
        where: { id: user.id },
        data: { emailVerified: true }
      });
      console.log(`  ✅ ${user.email}: emailVerified → true`);
      updated++;
    }
    
    console.log(`\n✅ ${updated} utilisateur(s) mis à jour\n`);
    
    // Vérification finale
    const allUsers = await prisma.user.findMany({
      select: {
        email: true,
        provider: true,
        emailVerified: true,
        profileComplete: true,
        fonction: true,
        specialite: true
      }
    });
    
    console.log('🔍 État final de tous les utilisateurs:\n');
    allUsers.forEach(u => {
      const emailIcon = u.emailVerified ? '✅' : '⚠️';
      const profileIcon = u.profileComplete ? '✅' : '⚠️';
      const profileInfo = u.fonction && u.specialite ? `(${u.fonction}/${u.specialite})` : '(incomplet)';
      console.log(`  ${u.email} [${u.provider}]:`);
      console.log(`    ${emailIcon} emailVerified: ${u.emailVerified}`);
      console.log(`    ${profileIcon} profileComplete: ${u.profileComplete} ${profileInfo}\n`);
    });
    
  } catch (error) {
    console.error('❌ Erreur:', error);
  } finally {
    await prisma.$disconnect();
  }
})();
