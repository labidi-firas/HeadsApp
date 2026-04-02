const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  try {
    // Clean up existing data
    console.log('🧹 Cleaning existing data...');
    await prisma.eventRegistration.deleteMany();
    await prisma.event.deleteMany();
    await prisma.laboratoire.deleteMany();
    await prisma.user.deleteMany();

    // Create Admin User
    console.log('👤 Creating admin user...');
    const adminPassword = await bcrypt.hash('Admin@123!', 10);
    const admin = await prisma.user.create({
      data: {
        nom: 'Admin',
        prenom: 'System',
        email: 'admin@headsapp.com',
        phone: '+1-800-ADMIN-01',
        password: adminPassword,
        role: 'ADMIN',
        statut: 'ACTIVE',
        isVerified: true,
        fonction: 'System Administrator',
        specialite: 'Administration',
      },
    });
    console.log('✅ Admin created:', admin.email);

    // Create Laboratory Users
    console.log('🏢 Creating laboratory users...');
    const lab1Password = await bcrypt.hash('Lab@123!', 10);
    const lab1User = await prisma.user.create({
      data: {
        nom: 'Pharma',
        prenom: 'Lab',
        email: 'contact@pharmalab.com',
        phone: '+33-1-23-45-67-89',
        password: lab1Password,
        role: 'LABORATORY',
        statut: 'ACTIVE',
        isVerified: true,
        fonction: 'Laboratory Director',
        specialite: 'Pharmaceutical Research',
      },
    });

    const lab1 = await prisma.laboratoire.create({
      data: {
        userId: lab1User.id,
        nomLaboratoire: 'PharmaLab Industries',
        contactEmail: 'contact@pharmalab.com',
        telephone: '+33-1-23-45-67-89',
        adresse: '123 Avenue des Champs-Élysées, 75008 Paris, France',
      },
    });
    console.log('✅ Laboratory created:', lab1.nomLaboratoire);

    const lab2Password = await bcrypt.hash('Lab@123!', 10);
    const lab2User = await prisma.user.create({
      data: {
        nom: 'BioMed',
        prenom: 'Lab',
        email: 'contact@biomed.com',
        phone: '+33-4-56-78-90-12',
        password: lab2Password,
        role: 'LABORATORY',
        statut: 'ACTIVE',
        isVerified: true,
        fonction: 'Lab Manager',
        specialite: 'Medical Devices',
      },
    });

    const lab2 = await prisma.laboratoire.create({
      data: {
        userId: lab2User.id,
        nomLaboratoire: 'BioMed Solutions',
        contactEmail: 'contact@biomed.com',
        telephone: '+33-4-56-78-90-12',
        adresse: '456 Rue de la République, 69002 Lyon, France',
      },
    });
    console.log('✅ Laboratory created:', lab2.nomLaboratoire);

    const lab3Password = await bcrypt.hash('Lab@123!', 10);
    const lab3User = await prisma.user.create({
      data: {
        nom: 'MediCare',
        prenom: 'Lab',
        email: 'contact@medicare.com',
        phone: '+33-5-67-89-01-23',
        password: lab3Password,
        role: 'LABORATORY',
        statut: 'ACTIVE',
        isVerified: true,
        fonction: 'Research Head',
        specialite: 'Healthcare Solutions',
      },
    });

    const lab3 = await prisma.laboratoire.create({
      data: {
        userId: lab3User.id,
        nomLaboratoire: 'MediCare France',
        contactEmail: 'contact@medicare.com',
        telephone: '+33-5-67-89-01-23',
        adresse: '789 Boulevard Victor Hugo, 31000 Toulouse, France',
      },
    });
    console.log('✅ Laboratory created:', lab3.nomLaboratoire);

    // Create Participant Users
    console.log('👥 Creating participant users...');
    const participantPassword = await bcrypt.hash('Participant@123!', 10);
    
    const participants = [];
    const participantNames = [
      { prenom: 'Marie', nom: 'Dupont', email: 'marie.dupont@email.com' },
      { prenom: 'Jean', nom: 'Martin', email: 'jean.martin@email.com' },
      { prenom: 'Sophie', nom: 'Bernard', email: 'sophie.bernard@email.com' },
      { prenom: 'Pierre', nom: 'Leclerc', email: 'pierre.leclerc@email.com' },
      { prenom: 'Claire', nom: 'Richard', email: 'claire.richard@email.com' },
    ];

    for (const name of participantNames) {
      const participant = await prisma.user.create({
        data: {
          nom: name.nom,
          prenom: name.prenom,
          email: name.email,
          phone: `+33-${Math.floor(Math.random() * 900000000 + 100000000)}`,
          password: participantPassword,
          role: 'PARTICIPANT',
          statut: 'ACTIVE',
          isVerified: true,
          fonction: 'Medical Professional',
          specialite: 'Internal Medicine',
        },
      });
      participants.push(participant);
      console.log(`✅ Participant created: ${participant.prenom} ${participant.nom}`);
    }

    // Create Events
    console.log('📅 Creating events...');
    const now = new Date();
    const events = [];

    const event1 = await prisma.event.create({
      data: {
        nom: 'International Medical Congress 2026',
        slug: 'medical-congress-2026',
        description: 'Annual international medical congress with keynote speakers and workshops',
        status: 'PUBLISHED',
        dateDebut: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
        dateFin: new Date(now.getTime() + 33 * 24 * 60 * 60 * 1000), // 33 days from now
        capacity: 500,
        contactEmail: 'congress@medical.com',
        contactPhoneNumber: '+33-1-23-45-67-89',
        location: { city: 'Paris', country: 'France', venue: 'Paris Convention Center' },
        association: 'International Medical Association',
        createdById: admin.id,
      },
    });
    events.push(event1);
    console.log('✅ Event created:', event1.nom);

    const event2 = await prisma.event.create({
      data: {
        nom: 'Cardiovascular Symposium',
        slug: 'cardio-symposium-2026',
        description: 'Specialized symposium focusing on latest cardiology research and treatments',
        status: 'PUBLISHED',
        dateDebut: new Date(now.getTime() + 45 * 24 * 60 * 60 * 1000),
        dateFin: new Date(now.getTime() + 46 * 24 * 60 * 60 * 1000),
        capacity: 300,
        contactEmail: 'cardio@medical.com',
        contactPhoneNumber: '+33-4-56-78-90-12',
        location: { city: 'Lyon', country: 'France', venue: 'Lyon Health Complex' },
        association: 'European Cardiology Society',
        createdById: admin.id,
      },
    });
    events.push(event2);
    console.log('✅ Event created:', event2.nom);

    const event3 = await prisma.event.create({
      data: {
        nom: 'Oncology Research Forum',
        slug: 'oncology-forum-2026',
        description: 'Forum for cancer research presenting breakthrough treatments',
        status: 'PUBLISHED',
        dateDebut: new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000),
        dateFin: new Date(now.getTime() + 62 * 24 * 60 * 60 * 1000),
        capacity: 250,
        contactEmail: 'oncology@medical.com',
        contactPhoneNumber: '+33-5-67-89-01-23',
        location: { city: 'Toulouse', country: 'France', venue: 'Toulouse Medical Institute' },
        association: 'International Oncology Network',
        createdById: admin.id,
      },
    });
    events.push(event3);
    console.log('✅ Event created:', event3.nom);

    // Create Event Registrations
    console.log('📝 Creating event registrations...');
    for (let i = 0; i < participants.length; i++) {
      const participant = participants[i];
      const event = events[i % events.length];
      
      await prisma.eventRegistration.create({
        data: {
          eventId: event.id,
          prenom: participant.prenom,
          nom: participant.nom,
          email: participant.email,
          phone: participant.phone,
          specialty: 'Internal Medicine',
          fonction: 'Medical Professional',
          institution: 'Medical Institute',
          motivation: 'Interested in latest medical research',
          accountOption: 'skip',
          userId: participant.id,
        },
      });
      console.log(`✅ Registered ${participant.prenom} ${participant.nom} to ${event.nom}`);
    }

    console.log('');
    console.log('✅ Database seeding completed successfully!');
    console.log('');
    console.log('📝 Created Accounts:');
    console.log('');
    console.log('🔐 ADMIN:');
    console.log('   Email: admin@headsapp.com');
    console.log('   Password: Admin@123!');
    console.log('');
    console.log('🔐 LABORATORIES:');
    console.log('   Email: contact@pharmalab.com');
    console.log('   Email: contact@biomed.com');
    console.log('   Email: contact@medicare.com');
    console.log('   Password: Lab@123!');
    console.log('');
    console.log('🔐 PARTICIPANTS:');
    participantNames.forEach((name) => {
      console.log(`   Email: ${name.email}`);
    });
    console.log('   Password: Participant@123!');
    console.log('');
    console.log('📊 Stats:');
    console.log(`   Total Users: ${1 + 3 + participantNames.length}`);
    console.log(`   Events Created: ${events.length}`);
    console.log(`   Registrations: ${participants.length}`);
    console.log('');
  } catch (error) {
    console.error('❌ Error during seeding:', error);
    throw error;
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
