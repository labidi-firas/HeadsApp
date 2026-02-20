const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function seedEvents() {
  console.log('🌱 Seeding events...');

  try {
    // Clear existing events (optional - comment out to keep existing events)
    // await prisma.event.deleteMany({});
    // console.log('✅ Cleared existing events');

    const events = [
      {
        nom: 'National Cardiology Congress 2026',
        description: 'Annual congress bringing together cardiologists from around the world to discuss latest advances in cardiovascular medicine.',
        status: 'PUBLISHED',
        dateDebut: new Date('2026-03-15T09:00:00Z'),
        dateFin: new Date('2026-03-17T18:00:00Z'),
        location: 'Paris Convention Center, Paris, France',
        association: 'French Society of Cardiology',
        contactEmail: 'info@cardiology-congress.fr',
        contactPhoneNumber: '+33 1 23 45 67 89',
        capacity: 1500,
      },
      {
        nom: 'European Dermatology Forum 2026',
        description: 'Leading forum for dermatologists to share research, innovations, and best practices in skin care.',
        status: 'PUBLISHED',
        dateDebut: new Date('2026-04-22T09:00:00Z'),
        dateFin: new Date('2026-04-24T18:00:00Z'),
        location: 'Lyon Convention Centre, Lyon, France',
        association: 'European Dermatology Association',
        contactEmail: 'contact@derm-forum.eu',
        contactPhoneNumber: '+33 4 78 90 12 34',
        capacity: 1000,
      },
      {
        nom: 'Oncology Innovation Symposium 2026',
        description: 'International symposium focused on cutting-edge cancer treatments and research breakthroughs.',
        status: 'PUBLISHED',
        dateDebut: new Date('2026-05-10T09:00:00Z'),
        dateFin: new Date('2026-05-12T18:00:00Z'),
        location: 'Marseille Palais des Congrès, Marseille, France',
        association: 'International Oncology Society',
        contactEmail: 'symposium@onco-innovation.org',
        contactPhoneNumber: '+33 4 91 23 45 67',
        capacity: 800,
      },
      {
        nom: 'Neurology Days 2026',
        description: 'Comprehensive conference covering neurological disorders, treatments, and research.',
        status: 'PUBLISHED',
        dateDebut: new Date('2026-06-05T09:00:00Z'),
        dateFin: new Date('2026-06-07T18:00:00Z'),
        location: 'Nice Acropolis, Nice, France',
        association: 'French Neurology Association',
        contactEmail: 'info@neurology-days.fr',
        contactPhoneNumber: '+33 4 93 12 34 56',
        capacity: 600,
      },
      {
        nom: 'Pediatrics World Conference 2026',
        description: 'Global gathering of pediatricians to discuss child healthcare advancements.',
        status: 'PUBLISHED',
        dateDebut: new Date('2026-07-15T09:00:00Z'),
        dateFin: new Date('2026-07-17T18:00:00Z'),
        location: 'Bordeaux Congress Center, Bordeaux, France',
        association: 'World Pediatrics Federation',
        contactEmail: 'conference@pediatrics-world.org',
        contactPhoneNumber: '+33 5 56 78 90 12',
        capacity: 1200,
      },
      {
        nom: 'Radiology Excellence Summit 2026',
        description: 'Summit showcasing latest imaging technologies and diagnostic techniques.',
        status: 'PUBLISHED',
        dateDebut: new Date('2026-08-20T09:00:00Z'),
        dateFin: new Date('2026-08-22T18:00:00Z'),
        location: 'Toulouse Space City, Toulouse, France',
        association: 'European Radiology Society',
        contactEmail: 'summit@radiology-excellence.eu',
        contactPhoneNumber: '+33 5 61 23 45 67',
        capacity: 900,
      },
      {
        nom: 'Internal Medicine Annual Meeting 2025',
        description: 'Past conference on general internal medicine practices and research.',
        status: 'COMPLETED',
        dateDebut: new Date('2025-02-10T09:00:00Z'),
        dateFin: new Date('2025-02-12T18:00:00Z'),
        location: 'Strasbourg Convention Center, Strasbourg, France',
        association: 'French Society of Internal Medicine',
        contactEmail: 'meeting@internal-med.fr',
        contactPhoneNumber: '+33 3 88 12 34 56',
        capacity: 750,
      },
    ];

    for (const eventData of events) {
      const event = await prisma.event.create({
        data: eventData,
      });
      console.log(`✅ Created event: ${event.nom}`);
    }

    console.log(`\n🎉 Successfully seeded ${events.length} events!`);
  } catch (error) {
    console.error('❌ Error seeding events:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

seedEvents()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
