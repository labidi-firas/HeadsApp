const { MongoClient } = require('mongodb');
require('dotenv').config();

async function run() {
    const uri = process.env.DATABASE_URL;
    const client = new MongoClient(uri);

    try {
        await client.connect();
        const db = client.db();
        const users = db.collection('users');
        const labs = db.collection('laboratories');

        const labRecords = await labs.find().toArray();
        console.log(`Found ${labRecords.length} laboratory records`);

        for (const lab of labRecords) {
            // Find the user by contactEmail or name
            const user = await users.findOne({ email: lab.contactEmail });
            if (user) {
                if (lab.userId !== user._id.toString()) {
                    console.log(`Fixing userId for lab ${lab.nomLaboratoire}: ${lab.userId} -> ${user._id}`);
                    await labs.updateOne(
                        { _id: lab._id },
                        { $set: { userId: user._id.toString() } }
                    );
                }
            } else {
                console.log(`No user found for lab email ${lab.contactEmail}`);
            }
        }

    } catch (e) {
        console.error(e);
    } finally {
        await client.close();
    }
}

run();
