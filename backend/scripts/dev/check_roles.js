require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function run() {
    try {
        const users = await prisma.user.findMany({ select: { role: true, statut: true, email: true } });
        console.log('Users data:', JSON.stringify(users, null, 2));
        const roles = [...new Set(users.map(u => u.role))];
        console.log('Found roles:', roles);
    } catch (e) {
        console.error(e);
    } finally {
        await prisma.$disconnect();
    }
}
run();
