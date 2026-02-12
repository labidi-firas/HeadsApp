// Script pour initialiser MongoDB Replica Set
const { MongoClient } = require('mongodb');

const url = 'mongodb://localhost:27017';

async function initReplicaSet() {
  console.log('🔧 Initialisation du Replica Set MongoDB...\n');
  
  const client = new MongoClient(url, { 
    serverSelectionTimeoutMS: 5000,
    directConnection: true 
  });

  try {
    await client.connect();
    console.log('✅ Connecté à MongoDB');

    const admin = client.db('admin');
    
    // Vérifier si le replica set est déjà initialisé
    try {
      const status = await admin.command({ replSetGetStatus: 1 });
      console.log('ℹ️  Le replica set est déjà initialisé!');
      console.log(`   Nom: ${status.set}`);
      console.log(`   État: ${status.myState === 1 ? 'PRIMARY' : status.myState === 2 ? 'SECONDARY' : 'OTHER'}`);
      return;
    } catch (err) {
      if (err.codeName !== 'NotYetInitialized') {
        throw err;
      }
      console.log('📋 Le replica set n\'est pas encore initialisé, initialisation...');
    }

    // Initialiser le replica set
    const config = {
      _id: 'rs0',
      members: [{ _id: 0, host: 'localhost:27017' }]
    };

    const result = await admin.command({ replSetInitiate: config });
    
    if (result.ok === 1) {
      console.log('\n✅ Replica set initialisé avec succès!');
      console.log('   Nom: rs0');
      console.log('   Membre: localhost:27017');
      console.log('\n📌 MongoDB est maintenant prêt pour Prisma!');
      console.log('\n🚀 Redémarrez le serveur backend avec: npm run dev');
    } else {
      console.log('❌ Erreur lors de l\'initialisation:', result);
    }

  } catch (error) {
    console.error('\n❌ Erreur:', error.message);
    
    if (error.message.includes('ECONNREFUSED')) {
      console.log('\n⚠️  MongoDB n\'est pas accessible.');
      console.log('   Vérifiez que le service MongoDB est démarré:');
      console.log('   net start MongoDB');
    } else if (error.message.includes('already initialized')) {
      console.log('\n✅ Le replica set est déjà initialisé!');
    }
  } finally {
    await client.close();
  }
}

initReplicaSet().catch(console.error);
