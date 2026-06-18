const prisma = require('../config/database');
const jwt = require('jsonwebtoken');
const { metrics } = require('../middleware/metrics');

// POST /api/attendance/check-in
async function checkIn(req, res) {
  try {
    const { token } = req.body;
    if (!token) {
      metrics.qrScans.inc({ status: 'failed' });
      return res.status(400).json({ success: false, message: 'QR token is required' });
    }

    // Debug: log first 80 chars so we can see what the QR actually contains
    console.log('[checkIn] token received:', token.slice(0, 80));

    if (!process.env.JWT_SECRET) {
      console.error('[checkIn] JWT_SECRET is not set in .env!');
      return res.status(500).json({ success: false, message: 'Server misconfiguration: JWT_SECRET missing' });
    }

    let payload;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET);
    } catch (jwtErr) {
      console.log('[checkIn] JWT verify failed:', jwtErr.message, '— trying legacy JSON fallback');

      // Legacy fallback: old badge QR encodes {"id":"<mongoId>","name":"...","email":"..."}
      let legacyBadge = null;
      try {
        const parsed = JSON.parse(token);
        if (parsed?.id) {
          legacyBadge = await prisma.badge.findUnique({ where: { id: parsed.id } });
        }
      } catch { /* not JSON */ }

      if (legacyBadge) {
        console.log('[checkIn] legacy badge found:', legacyBadge.badgeId);
        payload = { bid: legacyBadge.badgeId, eid: legacyBadge.eventId, type: 'checkin' };
      } else {
        console.log('[checkIn] no badge found — token rejected');
        metrics.qrScans.inc({ status: 'failed' });
        return res.status(400).json({ success: false, message: 'Invalid or expired QR token' });
      }
    }

    if (payload.type !== 'checkin') {
      return res.status(400).json({ success: false, message: 'Invalid token type' });
    }

    const { bid: badgeId, eid: eventId } = payload;

    // Load the badge
    const badge = await prisma.badge.findUnique({
      where: { badgeId },
      include: { event: true },
    });

    if (!badge) return res.status(404).json({ success: false, message: 'Badge not found' });
    if (badge.eventId !== eventId) return res.status(400).json({ success: false, message: 'Event mismatch' });

    // Prevent duplicate check-in
    const existing = await prisma.attendanceRecord.findFirst({
      where: { badgeId, eventId },
    });
    if (existing) {
      metrics.qrScans.inc({ status: 'duplicate' });
      return res.status(409).json({
        success: false,
        message: 'Participant already checked in',
        checkedInAt: existing.checkedInAt,
        participant: { name: existing.participantName, email: existing.participantEmail },
      });
    }

    // Create attendance record
    const record = await prisma.attendanceRecord.create({
      data: {
        badgeDbId:       badge.id,
        badgeId:         badge.badgeId,
        eventId:         badge.eventId,
        participantName: badge.participantName,
        participantEmail: badge.participantEmail,
        specialty:       badge.specialty,
        laboratoryName:  badge.laboratoryName,
        checkedInBy:     req.user?.id || '',
      },
    });

    // Upsert official attendee
    await prisma.officialAttendee.upsert({
      where: { eventId_email: { eventId: badge.eventId, email: badge.participantEmail } },
      update: {
        checkedInAt:      record.checkedInAt,
        attendanceStatus: 'PRESENT',
        badgeId:          badge.badgeId,
        laboratoryName:   badge.laboratoryName,
        specialty:        badge.specialty,
      },
      create: {
        eventId:          badge.eventId,
        badgeId:          badge.badgeId,
        fullName:         badge.participantName,
        email:            badge.participantEmail,
        specialty:        badge.specialty,
        laboratoryName:   badge.laboratoryName,
        checkedInAt:      record.checkedInAt,
        attendanceStatus: 'PRESENT',
      },
    });

    metrics.qrScans.inc({ status: 'success' });
    res.status(201).json({
      success: true,
      message: 'Check-in successful',
      record,
      participant: {
        name:          badge.participantName,
        email:         badge.participantEmail,
        specialty:     badge.specialty,
        laboratoryName: badge.laboratoryName,
        event:         badge.event?.nom,
      },
    });
  } catch (err) {
    console.error('checkIn:', err);
    res.status(500).json({ success: false, message: err.message });
  }
}

// GET /api/attendance/event/:eventId
async function getByEvent(req, res) {
  try {
    const { eventId } = req.params;
    const records = await prisma.attendanceRecord.findMany({
      where: { eventId },
      orderBy: { checkedInAt: 'desc' },
    });
    res.json({ success: true, records });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

// GET /api/attendance/event/:eventId/stats
async function getStats(req, res) {
  try {
    const { eventId } = req.params;
    const [total, today] = await Promise.all([
      prisma.attendanceRecord.count({ where: { eventId } }),
      prisma.attendanceRecord.count({
        where: {
          eventId,
          checkedInAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) },
        },
      }),
    ]);
    const totalBadges = await prisma.badge.count({ where: { eventId } });
    res.json({ success: true, stats: { total, today, totalBadges, remaining: totalBadges - total } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

module.exports = { checkIn, getByEvent, getStats };
