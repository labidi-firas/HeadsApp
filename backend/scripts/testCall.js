/**
 * Test: trigger one direct TwiML outbound call.
 * Usage: node scripts/testCall.js +213XXXXXXXXX [registrationId]
 *
 * If registrationId is provided, uses real DB data.
 * Otherwise uses mock data so you can test without a real registration.
 */
require('dotenv').config();
const twilio = require('twilio');

const TO_PHONE        = process.argv[2];
const REGISTRATION_ID = process.argv[3] || 'test-reg-id';

if (!TO_PHONE) {
  console.error('Usage: node scripts/testCall.js +213XXXXXXXXX [registrationId]');
  process.exit(1);
}

const client  = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
const BASE    = process.env.BACKEND_PUBLIC_URL;

async function testCall() {
  console.log('\n🔍 Config check:');
  console.log('  Account SID  :', process.env.TWILIO_ACCOUNT_SID);
  console.log('  Auth Token   :', process.env.TWILIO_AUTH_TOKEN?.slice(0, 6) + '...');
  console.log('  From         :', process.env.TWILIO_PHONE_NUMBER);
  console.log('  Backend URL  :', BASE);
  console.log('  Calling      :', TO_PHONE);
  console.log('  Registration :', REGISTRATION_ID);
  console.log('');

  if (!BASE || BASE.includes('your-ngrok')) {
    console.error('❌ BACKEND_PUBLIC_URL is not set in .env!');
    console.error('   Run: ngrok http 5001');
    console.error('   Then paste the HTTPS URL into .env as BACKEND_PUBLIC_URL');
    process.exit(1);
  }

  // Verify Twilio credentials
  try {
    const account = await client.api.accounts(process.env.TWILIO_ACCOUNT_SID).fetch();
    console.log('✅ Twilio auth OK — Account:', account.friendlyName);
  } catch (err) {
    console.error('❌ Twilio auth FAILED:', err.message);
    process.exit(1);
  }

  // Trigger direct TwiML call (no Studio)
  const voiceUrl  = `${BASE}/api/calls/voice?registrationId=${REGISTRATION_ID}`;
  const statusUrl = `${BASE}/api/calls/status?registrationId=${REGISTRATION_ID}`;

  console.log('\n📡 Voice URL:', voiceUrl);

  try {
    const call = await client.calls.create({
      to:                   TO_PHONE,
      from:                 process.env.TWILIO_PHONE_NUMBER,
      url:                  voiceUrl,
      method:               'GET',
      statusCallback:       statusUrl,
      statusCallbackMethod: 'POST',
      statusCallbackEvent:  ['initiated', 'answered', 'completed'],
    });

       console.log('   Call SID :', call.sid);
    console.log('   Status   :', call.status);
    console.log('\n📞 Your phone should ring in a few seconds...');
    console.log('   Answer and say: "Oui c\'est moi" → then "Oui je confirme"');
  } catch (err) {
    console.error('\n❌ Call failed:', err.message);
    if (err.code === 20003) console.error('   → Wrong TWILIO_AUTH_TOKEN in .env');
    if (err.code === 21211) console.error('   → Invalid phone format. Use +213XXXXXXXXX');
    if (err.code === 21214) console.error('   → Phone not verified in Twilio trial account');
    if (err.code === 21608) console.error('   → Phone not verified. Go to console.twilio.com → Verified Caller IDs');
  }
}

testCall();
