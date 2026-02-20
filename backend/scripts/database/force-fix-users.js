const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

(async () => {
  try {
    console.log('\n🔄 Correction FORCÉE de emailVerified pour tous les comptes locaux avec profil complet...\n');
    
    // Récupérer TOUS les utilisateurs
    const allUsers = await prisma.user.findMany();
    
    let updated = 0;
    
    for (const user of allUsers) {
      // Pour les comptes LOCAUX avec fonction + specialite → emailVerified=true
      if (user.provider === 'local' && user.fonction && user.specialite && !user.emailVerified) {
        await prisma.user.update({
          where: { id: user.id },
          data: { emailVerified: true, profileComplete: true }
        });
        console.log(`  ✅ ${user.email}: emailVerified=true, profileComplete=true`);
        updated++;
      }
      // Pour les comptes GOOGLE sans fonction/specialite → profileComplete=false
      else if (user.provider === 'google' && (!user.fonction || !user.specialite)) {
        if (user.profileComplete) {
          await prisma.user.update({
            where: { id: user.id },
            data: { profileComplete: false }
          });
          console.log(`  ⚠️ ${user.email}: profileComplete=false (manque fonction/specialite)`);
          updated++;
        }
      }
    }
    
    console.log(`\n✅ ${updated} utilisateur(s) corrigé(s)\n`);
    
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
    
    console.log('🔍 État final:\n');
    verif.forEach(u => {
      const emailIcon = u.emailVerified ? '✅' : '❌';
      const profileIcon = u.profileComplete ? '✅' : '⚠️';
      const profileInfo = u.fonction && u.specialite ? `(${u.fonction}/${u.specialite})` : '(⚠️ incomplet)';
      const canLogin = (u.emailVerified && u.profileComplete) ? '🟢 Peut se connecter' : '🔴 Connexion bloquée';
      
      console.log(`  📧 ${u.email} [${u.provider}]:`);
      console.log(`     ${emailIcon} emailVerified: ${u.emailVerified}`);
      console.log(`     ${profileIcon} profileComplete: ${u.profileComplete} ${profileInfo}`);
      console.log(`     → ${canLogin}\n`);
    });
    
  } catch (error) {
    console.error('❌ Erreur:', error.message);
  } finally {
    await prisma.$disconnect();
  }
})();
