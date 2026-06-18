const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient({
  log: process.env.PRISMA_LOG ? process.env.PRISMA_LOG.split(',') : ['warn', 'error'],
});


// ─── Connection ───────────────────────────────────────────────────────────────
prisma.$connect()
  .then(() => {
    console.log('✅ MongoDB connection established successfully via Prisma');
  })
  .catch((error) => {
    console.error('❌ MongoDB connection error:', error.message);
  });

process.on('beforeExit', async () => {
  await prisma.$disconnect();
  console.log('🔌 Disconnected from MongoDB');
});

module.exports = prisma;
