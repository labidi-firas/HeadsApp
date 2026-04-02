const twilio = require('twilio');
const prisma  = require('../config/database');

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

/**
 * Extract readable location string from Event.location (Json field)
 */
function extractLocation(locationJson) {
  if (!locationJson) return 'lieu à confirmer';
  if (typeof locationJson === 'string') return locationJson;
  return (
    locationJson.ville    ||
    locationJson.city     ||
    locationJson.nom      ||
    locationJson.name     ||
    locationJson.adresse  ||
    locationJson.address  ||
    'lieu à confirmer'
  );
}

/**
 * Initiate one outbound call via direct Twilio Calls API (no Studio).
 * Twilio will hit GET /api/calls/voice?registrationId=xxx to get TwiML.
 */
async function initiateReminderCall(registration, event) {
  const phone = registration.phone;
  if (!phone) return null;

  const existing = await prisma.callLog.findFirst({
    where: { registrationId: registration.id },
  });

  if (existing?.status === 'confirmed') return null;
  if (existing?.status === 'declined')  return null;
  if (existing && existing.attempts >= 3) return null;

  const BASE = process.env.BACKEND_PUBLIC_URL;
  const voiceUrl  = `${BASE}/api/calls/voice?registrationId=${registration.id}`;
  const statusUrl = `${BASE}/api/calls/status?registrationId=${registration.id}`;

  try {
    const call = await client.calls.create({
      to:                    phone,
      from:                  process.env.TWILIO_PHONE_NUMBER,
      url:                   voiceUrl,          // TwiML webhook
      method:                'GET',
      statusCallback:        statusUrl,
      statusCallbackMethod:  'POST',
      statusCallbackEvent:   ['initiated', 'answered', 'completed'],
      machineDetection:      'DetectMessageEnd', // skip voicemail
    });

    if (existing) {
      await prisma.callLog.update({
        where: { id: existing.id },
        data:  { executionSid: call.sid, status: 'initiated', attempts: existing.attempts + 1 },
      });
    } else {
      await prisma.callLog.create({
        data: {
          registrationId: registration.id,
          eventId:        event.id,
          phone,
          executionSid:   call.sid,
          status:         'initiated',
          attempts:       1,
        },
      });
    }

    console.log(`[CallReminder] ✓ Called ${phone} — SID: ${call.sid}`);
    return call.sid;
  } catch (err) {
    console.error(`[CallReminder] ✗ Failed to call ${phone}:`, err.message);
    return null;
  }
}

/**
 * Find all PUBLISHED events happening tomorrow and call every registered
 * participant that has a phone number.
 */
async function sendEventReminders() {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const start = new Date(tomorrow); start.setHours(0, 0, 0, 0);
  const end   = new Date(tomorrow); end.setHours(23, 59, 59, 999);

  console.log(`[CallReminder] Scanning events for ${start.toDateString()}…`);

  const events = await prisma.event.findMany({
    where: { dateDebut: { gte: start, lte: end }, status: 'PUBLISHED' },
  });

  if (!events.length) {
    console.log('[CallReminder] No published events found for tomorrow.');
    return 0;
  }

  let total = 0;
  for (const event of events) {
    const registrations = await prisma.eventRegistration.findMany({
      where: { eventId: event.id, phone: { not: null }, status: { not: 'cancelled' } },
    });

    console.log(`[CallReminder] "${event.nom}": ${registrations.length} registrations with phone`);

    for (const reg of registrations) {
      const sid = await initiateReminderCall(reg, event);
      if (sid) total++;
      await new Promise((r) => setTimeout(r, 500));
    }
  }

  console.log(`[CallReminder] Done — ${total} calls initiated.`);
  return total;
}

/**
 * Trigger reminders for one specific event (admin manual trigger).
 */
async function sendEventRemindersByEventId(eventId) {
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event) throw new Error(`Event ${eventId} not found`);

  const registrations = await prisma.eventRegistration.findMany({
    where: { eventId, phone: { not: null }, status: { not: 'cancelled' } },
  });

  let count = 0;
  for (const reg of registrations) {
    const sid = await initiateReminderCall(reg, event);
    if (sid) count++;
    await new Promise((r) => setTimeout(r, 500));
  }
  return count;
}

module.exports = { sendEventReminders, sendEventRemindersByEventId, initiateReminderCall, extractLocation };
