const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const prisma = new PrismaClient();

const logFile = 'debug_report.txt';
fs.writeFileSync(logFile, ''); // Clear file

const originalLog = console.log;
console.log = function (...args) {
    const msg = args.map(arg => typeof arg === 'object' ? JSON.stringify(arg) : String(arg)).join(' ');
    originalLog.apply(console, args);
    fs.appendFileSync(logFile, msg + '\n');
};

async function debugLaboratories() {
    console.log('🔍 Starting Laboratory Debug...');

    try {
        // 1. Count total users
        const totalUsers = await prisma.user.count();
        console.log(`📊 Total Users in DB: ${totalUsers}`);

        // 2. Fetch all users to inspect roles
        const labs = await prisma.user.findMany({
            take: 20,
            where: {},
            select: {
                id: true,
                email: true,
                nom: true,
                prenom: true,
                isActive: true,
                role: true
            }
        });

        console.log(`🧪 Found ${labs.length} users with role 'LABORATOIRE'`);

        if (labs.length === 0) {
            console.log('⚠️ No users found with role LABORATOIRE. Checking for lowercase...');
            // Check for lowercase just in case
            // Note: If using Enum, this might fail or return nothing if schema enforces Enum.
            // But we can try raw query or just skip.
        }

        // 3. Inspect each lab
        for (const lab of labs) {
            console.log(`\n--------------------------------------------------`);
            console.log(`👤 User: ${lab.prenom} ${lab.nom} (${lab.email})`);
            console.log(`   ID: ${lab.id}`);
            console.log(`   Role: ${lab.role}`);
            console.log(`   Active: ${lab.isActive ? '✅ YES' : '❌ NO'}`);

            // Check specific conditions for getPublicLaboratories
            if (!lab.isActive) {
                console.log('   ⚠️ HIDDEN: User is not active.');
            }

            // Check Laboratory details
            const labDetails = await prisma.laboratoire.findUnique({
                where: { userId: lab.id }
            });

            if (labDetails) {
                console.log(`   🏥 Lab Details: Found (Name: ${labDetails.nomLaboratoire})`);
            } else {
                console.log(`   ⚠️ Lab Details: NOT FOUND (Using name fallback)`);
            }
        }

        console.log(`\n--------------------------------------------------`);
        console.log('✅ Debug Complete.');

        // 4. Inspect Laboratoire table directly
        console.log(`\n--------------------------------------------------`);
        console.log('🏗️  Checking Laboratoire Table directly...');
        const allLabs = await prisma.laboratoire.findMany();
        console.log(`found ${allLabs.length} records in Laboratoire table.`);
        allLabs.forEach(l => {
            console.log(`   - Lab: ${l.nomLaboratoire} (Linked User ID: ${l.userId})`);
        });

    } catch (error) {
        console.error('❌ Error during debug:', error);
    } finally {
        await prisma.$disconnect();
    }
}

debugLaboratories();
