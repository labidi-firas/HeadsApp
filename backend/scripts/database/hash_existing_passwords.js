const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    console.log('🚀 Starting password recovery/hashing script...');

    try {
        const users = await prisma.user.findMany();
        console.log(`🔍 Found ${users.length} users in total.`);

        let updatedCount = 0;

        for (const user of users) {
            // Check if password looks like plain text
            // Bcrypt hashes usually start with $2a$ or $2b$ and are around 60 chars long
            const isHashed = user.password.startsWith('$2') && user.password.length >= 50;

            if (!isHashed || user.password === 'Contact123*') {
                const plainPassword = user.password === '' || user.password === 'Contact123*' ? 'Contact123*' : user.password;

                console.log(`  Updating password for user: ${user.email} (Current: ${user.password})`);

                const hashedPassword = await bcrypt.hash(plainPassword, 10);

                await prisma.user.update({
                    where: { id: user.id },
                    data: { password: hashedPassword }
                });

                updatedCount++;
            }
        }

        console.log(`✅ Finished! Updated ${updatedCount} users.`);
    } catch (error) {
        console.error('❌ Error updating passwords:', error);
    } finally {
        await prisma.$disconnect();
    }
}

main();
