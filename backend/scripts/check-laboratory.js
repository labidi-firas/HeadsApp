const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function checkLaboratory() {
  try {
    // Find all LABORATORY users
    const laboratoryUsers = await prisma.user.findMany({
      where: { role: 'LABORATORY' },
      select: {
        id: true,
        nom: true,
        prenom: true,
        email: true,
        role: true,
      },
    });

    console.log(`\n📋 Found ${laboratoryUsers.length} LABORATORY users:`);
    laboratoryUsers.forEach((user, index) => {
      console.log(`\n${index + 1}. ${user.prenom} ${user.nom} (${user.email})`);
      console.log(`   ID: ${user.id}`);
    });

    // Check if each has a Laboratoire record
    console.log(`\n🔍 Checking for associated Laboratoire records...\n`);
    
    for (const user of laboratoryUsers) {
      const laboratoire = await prisma.laboratoire.findUnique({
        where: { userId: user.id },
      });

      if (laboratoire) {
        console.log(`✅ ${user.email}: HAS Laboratoire record`);
        console.log(`   Laboratoire ID: ${laboratoire.id}`);
        console.log(`   Name: ${laboratoire.nomLaboratoire}`);
      } else {
        console.log(`❌ ${user.email}: NO Laboratoire record`);
      }
    }

    // List all Laboratoire records
    const allLabs = await prisma.laboratoire.findMany({
      include: {
        _count: {
          select: { prisesEnCharge: true },
        },
      },
    });

    console.log(`\n📊 Total Laboratoire records: ${allLabs.length}`);
    allLabs.forEach((lab, index) => {
      console.log(`\n${index + 1}. ${lab.nomLaboratoire}`);
      console.log(`   ID: ${lab.id}`);
      console.log(`   User ID: ${lab.userId}`);
      console.log(`   Prise en Charge count: ${lab._count.prisesEnCharge}`);
    });

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkLaboratory();
