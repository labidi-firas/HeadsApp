const twilio  = require('twilio');
const axios   = require('axios');
const prisma  = require('../config/database');
const { sendEventRemindersByEventId, extractLocation } = require('../services/callReminderService');

const VoiceResponse = twilio.twiml.VoiceResponse;

// ─── Intent detection (fast, no LLM cost) ────────────────────────────────────

const YES_IDENTITY = ['oui', 'yes', "c'est moi", "c'est bien moi", 'exact', 'effectivement', 'tout à fait', 'absolument', 'bien sûr', 'correct'];
const NO_IDENTITY  = ['non', 'no', 'pas moi', "ce n'est pas moi", 'erreur', 'faux numéro', 'mauvais numéro'];
const YES_ATTEND   = ['oui', 'yes', 'présent', 'serai là', "j'y serai", 'confirme', 'je confirme', 'je viendrai', 'bien sûr', 'absolument', 'tout à fait', 'ok', "d'accord"];
const NO_ATTEND    = ['non', 'no', 'absent', 'pas là', 'ne peux pas', 'impossible', 'annule', 'malheureusement', 'ne viendrai pas', 'ne peut pas'];

function normalize(s) {
  return (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}
function matchesAny(speech, words) {
  const s = normalize(speech);
  return words.some((w) => s.includes(normalize(w)));
}

// ─── OpenAI LLM ──────────────────────────────────────────────────────────────

async function askLLM(systemPrompt, userMessage) {
  const response = await axios.post(
    'https://api.openai.com/v1/chat/completions',
    {
      model:       'gpt-4o-mini',
      temperature: 0.3,
      max_tokens:  100,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user',   content: userMessage  },
      ],
    },
    {
      headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
      timeout: 8000,
    }
  );
  return response.data.choices[0].message.content.trim();
}

// ─── TwiML helpers ────────────────────────────────────────────────────────────

const VOICE_OPTS = { language: 'fr-FR', voice: 'Polly.Celine' };

function buildGatherTwiml(sayText, gatherAction) {
  const twiml  = new VoiceResponse();
  const gather = twiml.gather({
    input:         'speech',
    language:      'fr-FR',
    speechTimeout: 'auto',
    action:        gatherAction,
    method:        'POST',
  });
  gather.say(VOICE_OPTS, sayText);
  // Fallback if no speech detected
  twiml.say(VOICE_OPTS, "Je n'ai pas entendu votre réponse. Au revoir.");
  twiml.hangup();
  return twiml.toString();
}

function buildSayAndHangup(text) {
  const twiml = new VoiceResponse();
  twiml.say(VOICE_OPTS, text);
  twiml.hangup();
  return twiml.toString();
}

function buildTransfer(text, phone) {
  const twiml = new VoiceResponse();
  twiml.say(VOICE_OPTS, text);
  if (phone) twiml.dial(phone);
  twiml.hangup();
  return twiml.toString();
}

// ─────────────────────────────────────────────────────────────────────────────
//  GET /api/calls/voice?registrationId=xxx
//  First TwiML webhook — Twilio calls this when the participant answers.
//  Asks for identity confirmation.
// ─────────────────────────────────────────────────────────────────────────────

async function handleVoice(req, res) {
  const { registrationId } = req.query;

  // Load registration + event from DB
  let registration = null;
  try {
    registration = await prisma.eventRegistration.findUnique({
      where: { id: registrationId },
      include: { event: true },
    });
  } catch { /* invalid ObjectID format */ }

  if (!registration) {
    res.type('text/xml').send(buildSayAndHangup('Une erreur est survenue. Au revoir.'));
    return;
  }

  // Mark as answered
  await prisma.callLog.updateMany({
    where: { registrationId, status: { not: 'confirmed' } },
    data:  { status: 'answered' },
  }).catch(() => {});

  const prenom = registration.prenom || 'cher participant';
  const nom    = registration.nom    || '';

  const BASE        = process.env.BACKEND_PUBLIC_URL;
  const gatherAction = `${BASE}/api/calls/gather?registrationId=${registrationId}&step=identity`;

  const text = `Bonjour, je souhaite parler à ${prenom} ${nom}. Est-ce vous ?`;

  res.type('text/xml').send(buildGatherTwiml(text, gatherAction));
}

// ─────────────────────────────────────────────────────────────────────────────
//  POST /api/calls/gather?registrationId=xxx&step=identity|attendance
//  Called after each Gather (speech input). Routes by step and intent.
// ─────────────────────────────────────────────────────────────────────────────

async function handleGather(req, res) {
  const { registrationId, step = 'identity' } = req.query;
  const speech = req.body.SpeechResult || '';

  console.log(`[CallGather] step=${step} speech="${speech}" reg=${registrationId}`);

  let registration = null;
  try {
    registration = await prisma.eventRegistration.findUnique({
      where: { id: registrationId },
      include: { event: true },
    });
  } catch { /* invalid ObjectID format */ }

  if (!registration) {
    res.type('text/xml').send(buildSayAndHangup('Une erreur est survenue. Au revoir.'));
    return;
  }

  const event        = registration.event;
  const prenom       = registration.prenom || 'cher participant';
  const nom          = registration.nom    || '';
  const eventNom     = event?.nom          || 'votre événement';
  const eventLocation = extractLocation(event?.location);
  const eventTime    = event?.dateDebut
    ? new Date(event.dateDebut).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    : 'heure à confirmer';

  const BASE        = process.env.BACKEND_PUBLIC_URL;
  const ADMIN_PHONE = process.env.ADMIN_PHONE;

  // ── STEP: identity ──────────────────────────────────────────────────────────
  if (step === 'identity') {
    if (matchesAny(speech, YES_IDENTITY)) {
      // Identity confirmed → give reminder + ask attendance
      await prisma.callLog.updateMany({
        where: { registrationId, status: { not: 'confirmed' } },
        data:  { status: 'in-progress' },
      }).catch(() => {});

      const text = `Bonjour ${prenom} ! Je vous appelle de la part de HeadsApp pour vous rappeler que demain vous avez l'événement "${eventNom}", à ${eventTime}, à ${eventLocation}. Confirmez-vous votre présence ?`;
      const action = `${BASE}/api/calls/gather?registrationId=${registrationId}&step=attendance`;
      return res.type('text/xml').send(buildGatherTwiml(text, action));
    }

    if (matchesAny(speech, NO_IDENTITY)) {
      return res.type('text/xml').send(
        buildSayAndHangup("Je suis désolé pour le dérangement. Bonne journée !")
      );
    }

    // Unclear — ask LLM to rephrase identity question
    try {
      const reply = await askLLM(
        `Tu es un assistant vocal pour HeadsApp. Tu essaies de vérifier si tu parles à ${prenom} ${nom}. La personne a dit quelque chose d'ambigu. Pose une question courte pour confirmer. En français, 1 phrase.`,
        speech
      );
      const action = `${BASE}/api/calls/gather?registrationId=${registrationId}&step=identity`;
      return res.type('text/xml').send(buildGatherTwiml(reply, action));
    } catch {
      const action = `${BASE}/api/calls/gather?registrationId=${registrationId}&step=identity`;
      return res.type('text/xml').send(
        buildGatherTwiml(`Pouvez-vous confirmer que vous êtes bien ${prenom} ${nom} ?`, action)
      );
    }
  }

  // ── STEP: attendance ────────────────────────────────────────────────────────
  if (step === 'attendance') {
    if (matchesAny(speech, YES_ATTEND)) {
      await prisma.callLog.updateMany({
        where: { registrationId },
        data:  { status: 'confirmed', confirmedAt: new Date() },
      }).catch(() => {});

      return res.type('text/xml').send(
        buildSayAndHangup(`Parfait ${prenom} ! Votre présence est confirmée pour ${eventNom}. Nous vous attendons demain à ${eventTime}. Bonne journée !`)
      );
    }

    if (matchesAny(speech, NO_ATTEND)) {
      await prisma.callLog.updateMany({
        where: { registrationId, status: { not: 'confirmed' } },
        data:  { status: 'declined' },
      }).catch(() => {});

      return res.type('text/xml').send(
        buildSayAndHangup(`Très bien ${prenom}, nous prenons note de votre absence. N'hésitez pas à nous recontacter. Bonne journée !`)
      );
    }

    // Question about the event — use LLM
    try {
      const reply = await askLLM(
        `Tu es un assistant vocal HeadsApp pour l'événement "${eventNom}" demain à ${eventTime} à ${eventLocation}. ` +
        `Tu parles avec ${prenom} ${nom}. Réponds à sa question en 2 phrases max, français, professionnel. ` +
        `Termine par: "Confirmez-vous votre présence ?" Si tu ne sais pas, dis que tu vas transférer vers un conseiller.`,
        speech
      );

      if (/transférer|conseiller|agent/i.test(reply)) {
        return res.type('text/xml').send(buildTransfer(reply, ADMIN_PHONE));
      }

      const action = `${BASE}/api/calls/gather?registrationId=${registrationId}&step=attendance`;
      return res.type('text/xml').send(buildGatherTwiml(reply, action));
    } catch {
      return res.type('text/xml').send(
        buildTransfer("Je rencontre une difficulté technique. Je vous transfère vers un conseiller.", ADMIN_PHONE)
      );
    }
  }

  // Fallback
  res.type('text/xml').send(buildSayAndHangup("Une erreur inattendue est survenue. Au revoir."));
}

// ─────────────────────────────────────────────────────────────────────────────
//  POST /api/calls/status?registrationId=xxx
//  Twilio status callback
// ─────────────────────────────────────────────────────────────────────────────

async function handleStatus(req, res) {
  const { registrationId } = req.query;
  const { CallStatus, CallSid } = req.body;

  const statusMap = {
    'completed':  'completed',
    'no-answer':  'no-answer',
    'busy':       'no-answer',
    'failed':     'failed',
    'in-progress':'in-progress',
  };

  if (registrationId && CallStatus) {
    const mapped = statusMap[CallStatus];
    if (mapped) {
      await prisma.callLog.updateMany({
        where: { registrationId, status: { not: 'confirmed' } },
        data:  { status: mapped },
      }).catch(() => {}); // silently ignore invalid ObjectID
    }
  }

  console.log(`[CallStatus] ${CallSid || '?'}: ${CallStatus}`);
  res.sendStatus(200);
}

// ─────────────────────────────────────────────────────────────────────────────
//  GET /api/calls/logs  (Admin)
// ─────────────────────────────────────────────────────────────────────────────

async function getCallLogs(req, res) {
  const { eventId, status, limit = 100 } = req.query;
  const logs = await prisma.callLog.findMany({
    where: {
      ...(eventId && { eventId }),
      ...(status  && { status  }),
    },
    orderBy: { createdAt: 'desc' },
    take:    Number(limit),
  });
  res.json({ success: true, data: logs, total: logs.length });
}

// ─────────────────────────────────────────────────────────────────────────────
//  POST /api/calls/trigger/:eventId  (Admin — manual trigger)
// ─────────────────────────────────────────────────────────────────────────────

async function triggerRemindersForEvent(req, res) {
  const { eventId } = req.params;
  try {
    const count = await sendEventRemindersByEventId(eventId);
    res.json({ success: true, message: `${count} appel(s) initié(s)` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

module.exports = {
  handleVoice,
  handleGather,
  handleStatus,
  getCallLogs,
  triggerRemindersForEvent,
};
