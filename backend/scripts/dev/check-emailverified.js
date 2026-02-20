const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

(async () => {
  try {
    const users = await prisma.user.findMany({
      select: { 
        email: true, 
        isEmailVerified: true, 
        emailVerified: true,
        fonction: true,
        specialite: true
      }
    });
    
    console.log('\n📊 État actuel des utilisateurs:\n');
    users.forEach(u => {
      const old = u.isEmailVerified !== undefined ? u.isEmailVerified : '❓';
      const nou = u.emailVerified;
      const profile = (u.fonction && u.specialite) ? '✅ Complet' : '⚠️ Incomplet';
      console.log(`  ${u.email}:`);
      console.log(`    isEmailVerified (ancien): ${old}`);
      console.log(`    emailVerified (nouveau): ${nou}`);
      console.log(`    Profil: ${profile}\n`);
    });
  } catch (error) {
    console.error('Erreur:', error);
  } finally {
    await prisma.$disconnect();
  }
})();
