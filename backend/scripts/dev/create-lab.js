const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function createLab() {
    console.log('🧪 Creating Laboratory User...');

    try {
        const email = 'lab@test.com';
        const password = 'Password123!';
        const hashedPassword = await bcrypt.hash(password, 10);

        // Clean up previous run
        await prisma.user.deleteMany({ where: { email } });
        // Also delete lab by emailContact if possible? No, relation is by userId.
        // If user is deleted, userId is gone. Lab record orphan with old userId.
        // But new user has new ID. So new Lab record will be created.
        // Old Lab record remains orphan. Clean it up?
        await prisma.laboratoire.deleteMany({ where: { contactEmail: email } });

        // Check if user exists
        const existing = await prisma.user.findUnique({
            where: { email }
        });

        if (existing) {
            console.log('⚠️ User already exists. Skipping creation.');
            return;
        }

        // Create User
        const user = await prisma.user.create({
            data: {
                email,
                motDePasse: hashedPassword,
                nom: 'Laboratory',
                prenom: 'Test',
                role: 'LABORATOIRE',
                isActive: true,
                emailVerified: true,
                fonction: 'Manager',
                specialite: 'Medical Analysis'
            }
        });

        console.log(`✅ Created User: ${user.email} (ID: ${user.id})`);

        // Create associated Laboratoire record
        const lab = await prisma.laboratoire.create({
            data: {
                userId: user.id,
                nomLaboratoire: 'Test Lab - Medical Analysis',
                adresse: '123 Test St',
                telephone: '12345678',
                contactEmail: email
            }
        });

        console.log(`✅ Created Laboratoire: ${lab.nomLaboratoire}`);
        console.log('🎉 Done! You can now select this laboratory in the dropdown.');

    } catch (error) {
        console.error('❌ Error creating lab:', error);
    } finally {
        await prisma.$disconnect();
    }
}

createLab();
