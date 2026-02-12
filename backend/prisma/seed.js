const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Début du seeding...');

  // Nettoyer la base de données (optionnel)
  console.log('🧹 Nettoyage de la base de données...');
  await prisma.notification.deleteMany();
  await prisma.résultatCorrespondance.deleteMany();
  await prisma.priseEnCharge.deleteMany();
  await prisma.participantOfficiel.deleteMany();
  await prisma.event.deleteMany();
  await prisma.laboratoire.deleteMany();
  await prisma.organisateur.deleteMany();
  await prisma.administrateur.deleteMany();
  await prisma.user.deleteMany();

  // Hasher les mots de passe
  const hashedPassword = await bcrypt.hash('password123', 10);

  // Créer un Administrateur
  console.log('👤 Création de l\'administrateur...');
  const admin = await prisma.user.create({
    data: {
      nom: 'Admin',
      prenom: 'Super',
      email: 'admin@headsapp.com',
      motDePasse: hashedPassword,
      role: 'ADMINISTRATEUR',
      administrateur: {
        create: {
          niveau: 'super_admin',
          permissions: ['all'],
        },
      },
    },
    include: {
      administrateur: true,
    },
  });
  console.log('✅ Administrateur créé:', admin.email);

  // Créer un Organisateur
  console.log('👤 Création de l\'organisateur...');
  const organisateur = await prisma.user.create({
    data: {
      nom: 'Martin',
      prenom: 'Sophie',
      email: 'sophie.martin@congresmedicaux.com',
      motDePasse: hashedPassword,
      role: 'ORGANISATEUR',
      organisateur: {
        create: {
          fonction: 'Responsable événements',
          organisation: 'Congrès Médicaux France',
        },
      },
    },
    include: {
      organisateur: true,
    },
  });
  console.log('✅ Organisateur créé:', organisateur.email);

  // Créer des Laboratoires
  console.log('🏢 Création des laboratoires...');
  const laboratoires = [];

  const lab1 = await prisma.user.create({
    data: {
      nom: 'Laboratoire',
      prenom: 'Pharma',
      email: 'contact@pharmalab.com',
      motDePasse: hashedPassword,
      role: 'LABORATOIRE',
      laboratoire: {
        create: {
          nomLaboratoire: 'PharmaLab Industries',
          contactEmail: 'contact@pharmalab.com',
          telephone: '+33 1 23 45 67 89',
          adresse: '123 Avenue des Champs-Élysées, 75008 Paris',
        },
      },
    },
    include: {
      laboratoire: true,
    },
  });
  laboratoires.push(lab1);
  console.log('✅ Laboratoire créé:', lab1.laboratoire.nomLaboratoire);

  const lab2 = await prisma.user.create({
    data: {
      nom: 'Laboratoire',
      prenom: 'BioMed',
      email: 'contact@biomed.com',
      motDePasse: hashedPassword,
      role: 'LABORATOIRE',
      laboratoire: {
        create: {
          nomLaboratoire: 'BioMed Solutions',
          contactEmail: 'contact@biomed.com',
          telephone: '+33 4 56 78 90 12',
          adresse: '456 Rue de la République, 69002 Lyon',
        },
      },
    },
    include: {
      laboratoire: true,
    },
  });
  laboratoires.push(lab2);
  console.log('✅ Laboratoire créé:', lab2.laboratoire.nomLaboratoire);

  const lab3 = await prisma.user.create({
    data: {
      nom: 'Laboratoire',
      prenom: 'MediCare',
      email: 'contact@medicare.com',
      motDePasse: hashedPassword,
      role: 'LABORATOIRE',
      laboratoire: {
        create: {
          nomLaboratoire: 'MediCare France',
          contactEmail: 'contact@medicare.com',
          telephone: '+33 5 67 89 01 23',
          adresse: '789 Boulevard Victor Hugo, 31000 Toulouse',
        },
      },
    },
    include: {
      laboratoire: true,
    },
  });
  laboratoires.push(lab3);
  console.log('✅ Laboratoire créé:', lab3.laboratoire.nomLaboratoire);

  console.log('');
  console.log('✅ Seeding terminé avec succès !');
  console.log('');
  console.log('📝 Comptes créés :');
  console.log('');
  console.log('🔐 ADMINISTRATEUR :');
  console.log('   Email: admin@headsapp.com');
  console.log('   Mot de passe: password123');
  console.log('');
  console.log('🔐 ORGANISATEUR :');
  console.log('   Email: sophie.martin@congresmedicaux.com');
  console.log('   Mot de passe: password123');
  console.log('');
  console.log('🔐 LABORATOIRES :');
  console.log('   Email: contact@pharmalab.com');
  console.log('   Mot de passe: password123');
  console.log('');
  console.log('   Email: contact@biomed.com');
  console.log('   Mot de passe: password123');
  console.log('');
  console.log('   Email: contact@medicare.com');
  console.log('   Mot de passe: password123');
  console.log('');
}

main()
  .catch((e) => {
    console.error('❌ Erreur lors du seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
