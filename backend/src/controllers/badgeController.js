const prisma = require('../config/database');
const { generateBadge } = require('../services/badgeService');
const { sendBadgeEmail } = require('../config/email');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');

function makeBadgeId() {
  return 'HDR-' + crypto.randomBytes(4).toString('hex').toUpperCase();
}

function makeQrToken(badgeId, eventId) {
  return jwt.sign(
    { bid: badgeId, eid: eventId, type: 'checkin' },
    process.env.JWT_SECRET,
    { expiresIn: '365d' }
  );
}

function fmtDate(d) {
  if (!d) return '';
  return new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

function fmtLocation(loc) {
  if (!loc) return '';
  if (typeof loc === 'string') return loc;
  return loc.address || loc.city || '';
}

// POST /api/badges/generate/registration/:registrationId
async function generateForRegistration(req, res) {
  try {
    const { registrationId } = req.params;

    const reg = await prisma.eventRegistration.findUnique({
      where: { id: registrationId },
      include: { event: true },
    });

    if (!reg) return res.status(404).json({ success: false, message: 'Registration not found' });
    if (reg.sponsorshipStatus !== 'approved') {
      return res.status(400).json({ success: false, message: 'Sponsorship must be approved before generating a badge' });
    }

    // Fetch laboratory name
    let laboratoryName = '';
    if (reg.requestedLaboratoryId) {
      const lab = await prisma.laboratoire.findUnique({ where: { id: reg.requestedLaboratoryId } });
      laboratoryName = lab?.nomLaboratoire || '';
    }

    const eventDate  = fmtDate(reg.event?.dateDebut);
    const eventLoc   = fmtLocation(reg.event?.location);
    const partName   = `${reg.prenom} ${reg.nom}`;

    // Reuse existing badge if token is still valid; only mint a new one if needed
    const existing = await prisma.badge.findFirst({ where: { registrationId } });
    let badge;
    if (existing) {
      let needsNewToken = false;
      try { jwt.verify(existing.qrToken, process.env.JWT_SECRET); } catch { needsNewToken = true; }
      if (needsNewToken) {
        const newQrToken = makeQrToken(existing.badgeId, reg.eventId);
        badge = await prisma.badge.update({ where: { id: existing.id }, data: { qrToken: newQrToken, laboratoryName } });
      } else {
        badge = await prisma.badge.update({ where: { id: existing.id }, data: { laboratoryName } });
      }
    } else {
      const badgeId = makeBadgeId();
      const qrToken = makeQrToken(badgeId, reg.eventId);
      badge = await prisma.badge.create({
        data: {
          badgeId,
          qrToken,
          participantName:  partName,
          participantEmail: reg.email,
          specialty:        reg.specialty,
          laboratoryName,
          eventId:          reg.eventId,
          registrationId,
        },
      });
    }

    // Fire off email asynchronously
    generateBadge({
      prenom: reg.prenom, nom: reg.nom, email: reg.email,
      specialite: reg.specialty, eventName: reg.event?.nom || '',
      eventDate, eventLocation: eventLoc, laboratoryName,
      priseEnChargeId: badge.id, qrToken: badge.qrToken,
    }).then(pdfBuffer => {
      sendBadgeEmail(reg.email, partName, reg.event?.nom || '', eventDate, laboratoryName, pdfBuffer)
        .then(() => prisma.badge.update({ where: { id: badge.id }, data: { emailedAt: new Date() } }))
        .catch(err => console.error('Badge email error:', err));
    }).catch(err => console.error('Badge PDF error:', err));

    res.status(201).json({ success: true, badge });
  } catch (err) {
    console.error('generateForRegistration:', err);
    res.status(500).json({ success: false, message: err.message });
  }
}

// POST /api/badges/generate/sponsorship/:priseEnChargeId
async function generateForSponsorship(req, res) {
  try {
    const { priseEnChargeId } = req.params;

    const pec = await prisma.priseEnCharge.findUnique({
      where: { id: priseEnChargeId },
      include: { event: true, laboratoire: true },
    });

    if (!pec) return res.status(404).json({ success: false, message: 'Sponsorship record not found' });

    const eventDate  = fmtDate(pec.event?.dateDebut);
    const eventLoc   = fmtLocation(pec.event?.location);
    const partName   = `${pec.prenom} ${pec.nom}`;
    const labName    = pec.laboratoire?.nomLaboratoire || '';

    // Reuse existing badge if token is still valid; only mint a new one if needed
    const existing = await prisma.badge.findFirst({ where: { priseEnChargeId } });
    let badge;
    if (existing) {
      let needsNewToken = false;
      try { jwt.verify(existing.qrToken, process.env.JWT_SECRET); } catch { needsNewToken = true; }
      if (needsNewToken) {
        const newQrToken = makeQrToken(existing.badgeId, pec.eventId);
        badge = await prisma.badge.update({ where: { id: existing.id }, data: { qrToken: newQrToken, laboratoryName: labName } });
      } else {
        badge = await prisma.badge.update({ where: { id: existing.id }, data: { laboratoryName: labName } });
      }
    } else {
      const badgeId = makeBadgeId();
      const qrToken = makeQrToken(badgeId, pec.eventId);
      badge = await prisma.badge.create({
        data: {
          badgeId,
          qrToken,
          participantName:  partName,
          participantEmail: pec.email || '',
          specialty:        pec.specialite,
          laboratoryName:   labName,
          eventId:          pec.eventId,
          priseEnChargeId,
        },
      });
    }

    if (pec.email) {
      generateBadge({
        prenom: pec.prenom, nom: pec.nom, email: pec.email || '',
        specialite: pec.specialite || '', eventName: pec.event?.nom || '',
        eventDate, eventLocation: eventLoc,
        laboratoryName: pec.laboratoire?.nomLaboratoire || '',
        priseEnChargeId: badge.id, qrToken: badge.qrToken,
      }).then(pdfBuffer => {
        sendBadgeEmail(pec.email, partName, pec.event?.nom || '', eventDate, pec.laboratoire?.nomLaboratoire || '', pdfBuffer)
          .then(() => prisma.badge.update({ where: { id: badge.id }, data: { emailedAt: new Date() } }))
          .catch(err => console.error('Badge email error:', err));
      }).catch(err => console.error('Badge PDF error:', err));
    }

    res.status(201).json({ success: true, badge });
  } catch (err) {
    console.error('generateForSponsorship:', err);
    res.status(500).json({ success: false, message: err.message });
  }
}

// GET /api/badges/event/:eventId
async function getByEvent(req, res) {
  try {
    const { eventId } = req.params;
    const badges = await prisma.badge.findMany({
      where: { eventId },
      orderBy: { issuedAt: 'desc' },
    });
    res.json({ success: true, badges });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

// GET /api/badges/:id/download  — stream PDF
async function downloadBadge(req, res) {
  try {
    const badge = await prisma.badge.findUnique({ where: { id: req.params.id }, include: { event: true } });
    if (!badge) return res.status(404).json({ success: false, message: 'Badge not found' });

    const [prenom, ...restNom] = badge.participantName.split(' ');
    const nom = restNom.join(' ');

    const pdfBuffer = await generateBadge({
      prenom, nom,
      email:          badge.participantEmail,
      specialite:     badge.specialty || '',
      eventName:      badge.event?.nom || '',
      eventDate:      fmtDate(badge.event?.dateDebut),
      eventLocation:  fmtLocation(badge.event?.location),
      laboratoryName: badge.laboratoryName || '',
      priseEnChargeId: badge.id,
      qrToken:        badge.qrToken,
    });

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="badge_${badge.badgeId}.pdf"`,
      'Content-Length': pdfBuffer.length,
    });
    res.send(pdfBuffer);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

// POST /api/badges/:id/send-email
async function sendEmail(req, res) {
  try {
    const badge = await prisma.badge.findUnique({ where: { id: req.params.id }, include: { event: true } });
    if (!badge) return res.status(404).json({ success: false, message: 'Badge not found' });

    const [prenom, ...restNom] = badge.participantName.split(' ');
    const nom = restNom.join(' ');

    const pdfBuffer = await generateBadge({
      prenom, nom,
      email:          badge.participantEmail,
      specialite:     badge.specialty || '',
      eventName:      badge.event?.nom || '',
      eventDate:      fmtDate(badge.event?.dateDebut),
      eventLocation:  fmtLocation(badge.event?.location),
      laboratoryName: badge.laboratoryName || '',
      priseEnChargeId: badge.id,
      qrToken:        badge.qrToken,
    });

    await sendBadgeEmail(
      badge.participantEmail,
      badge.participantName,
      badge.event?.nom || '',
      fmtDate(badge.event?.dateDebut),
      badge.laboratoryName || '',
      pdfBuffer
    );

    await prisma.badge.update({ where: { id: badge.id }, data: { emailedAt: new Date() } });

    res.json({ success: true, message: 'Badge emailed successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

module.exports = { generateForRegistration, generateForSponsorship, getByEvent, downloadBadge, sendEmail };
