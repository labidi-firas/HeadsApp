const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function fixRoleTypo() {
  try {
    // Find users with the typo
    const usersWithTypo = await prisma.$runCommandRaw({
      find: 'users',
      filter: { role: 'ADMINISTARTEUR' }
    });
    
    console.log('Found users with typo:', usersWithTypo);
    
    // Fix the typo
    const result = await prisma.$runCommandRaw({
      update: 'users',
      updates: [{
        q: { role: 'ADMINISTARTEUR' },
        u: { $set: { role: 'ADMINISTRATEUR' } },
        multi: true
      }]
    });
    
    console.log('✅ Fixed role typo:', result);
    
    // Verify the fix
    const fixed = await prisma.user.findMany({
      where: { role: 'ADMINISTRATEUR' },
      select: { email: true, role: true }
    });
    
    console.log('✅ Admin users after fix:', fixed);
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

fixRoleTypo();
