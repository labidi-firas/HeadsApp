const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient({
  log: process.env.PRISMA_LOG ? process.env.PRISMA_LOG.split(',') : ['query', 'info', 'warn', 'error'],
});

// Connection management
prisma.$connect()
  .then(() => {
    console.log('✅ MongoDB connection established successfully via Prisma');
  })
  .catch((error) => {
    console.error('❌ MongoDB connection error:', error.message);
    // Don't kill the process, just log the error
  });

// Handle graceful disconnection
process.on('beforeExit', async () => {
  await prisma.$disconnect();
  console.log('🔌 Disconnected from MongoDB');
});

module.exports = prisma;
