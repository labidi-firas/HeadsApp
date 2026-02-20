const { MongoClient } = require('mongodb');
require('dotenv').config();

async function run() {
    const uri = process.env.DATABASE_URL;
    if (!uri) {
        console.error('DATABASE_URL is missing');
        return;
    }

    const client = new MongoClient(uri);

    try {
        await client.connect();
        console.log('Connected to MongoDB');
        const db = client.db();
        const users = db.collection('users');

        // Update roles
        const res1 = await users.updateMany(
            { role: 'ADMINISTRATEUR' },
            { $set: { role: 'ADMIN' } }
        );
        console.log(`Updated ${res1.modifiedCount} admins`);

        const res2 = await users.updateMany(
            { role: 'LABORATOIRE' },
            { $set: { role: 'LABORATORY' } }
        );
        console.log(`Updated ${res2.modifiedCount} laboratories`);

        // Fix field names
        const res3 = await users.updateMany(
            { motDePasse: { $exists: true } },
            [
                { $set: { password: '$motDePasse' } },
                { $unset: ['motDePasse'] }
            ]
        );
        console.log(`Renamed motDePasse to password for ${res3.modifiedCount} users`);

        const res4 = await users.updateMany(
            { isActive: { $exists: true } },
            [
                { $set: { statut: { $cond: { if: '$isActive', then: 'ACTIVE', else: 'INACTIVE' } } } },
                { $unset: ['isActive'] }
            ]
        );
        console.log(`Mapped isActive to statut for ${res4.modifiedCount} users`);

        const res5 = await users.updateMany(
            { emailVerified: { $exists: true } },
            [
                { $set: { isVerified: '$emailVerified' } },
                { $unset: ['emailVerified'] }
            ]
        );
        console.log(`Renamed emailVerified to isVerified for ${res5.modifiedCount} users`);

        const now = new Date();
        const res6 = await users.updateMany(
            { createdAt: { $exists: false } },
            { $set: { createdAt: now, updatedAt: now } }
        );
        console.log(`Added timestamps for ${res6.modifiedCount} users`);

        const res7 = await users.updateMany(
            { updatedAt: { $exists: false } },
            { $set: { updatedAt: now } }
        );
        console.log(`Added missing updatedAt for ${res7.modifiedCount} users`);

    } catch (e) {
        console.error(e);
    } finally {
        await client.close();
    }
}

run();
