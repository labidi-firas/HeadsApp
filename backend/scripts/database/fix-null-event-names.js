const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function fixNullEventNames() {
  try {
    console.log('🔍 Checking for events with null names...');

    // Find events with null or empty names using raw query
    const eventsWithNullNames = await prisma.$runCommandRaw({
      find: 'events',
      filter: {
        $or: [
          { nom: null },
          { nom: '' }
        ]
      }
    });

    const count = eventsWithNullNames.cursor.firstBatch.length;
    console.log(`📊 Found ${count} events with null or empty names`);

    if (count === 0) {
      console.log('✅ No events need fixing!');
      return;
    }

    // Display the problematic events
    console.log('\n📋 Events with null/empty names:');
    eventsWithNullNames.cursor.firstBatch.forEach((event, index) => {
      console.log(`  ${index + 1}. ID: ${event._id}`);
      console.log(`     Status: ${event.status || 'N/A'}`);
      console.log(`     Description: ${event.description || 'N/A'}`);
    });

    // Option 1: Delete them (if they're invalid test data)
    console.log('\n❌ Deleting events with null/empty names...');
    
    // Use raw MongoDB command to delete
    const deleteResult = await prisma.$runCommandRaw({
      delete: 'events',
      deletes: [
        {
          q: {
            $or: [
              { nom: null },
              { nom: '' }
            ]
          },
          limit: 0
        }
      ]
    });

    console.log(`✅ Deleted ${deleteResult.n} events with null/empty names`);

    // Verify the fix
    const verifyResult = await prisma.$runCommandRaw({
      find: 'events',
      filter: {
        $or: [
          { nom: null },
          { nom: '' }
        ]
      }
    });

    const remainingCount = verifyResult.cursor.firstBatch.length;

    if (remainingCount === 0) {
      console.log('✅ All events now have valid names!');
    } else {
      console.log(`⚠️  Warning: ${remainingCount} events still have null/empty names`);
    }

  } catch (error) {
    console.error('❌ Error fixing event names:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

fixNullEventNames()
  .then(() => {
    console.log('\n🎉 Done!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Script failed:', error);
    process.exit(1);
  });
