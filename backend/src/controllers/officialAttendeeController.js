const prisma = require('../config/database');

// GET /api/official-attendees/event/:eventId
async function getByEvent(req, res) {
  try {
    const { eventId } = req.params;
    const attendees = await prisma.officialAttendee.findMany({
      where: { eventId },
      orderBy: { checkedInAt: 'desc' },
    });
    res.json({ success: true, attendees });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

// POST /api/official-attendees/event/:eventId  — manual add
async function manualAdd(req, res) {
  try {
    const { eventId } = req.params;
    const { fullName, email, specialty, laboratoryName } = req.body;

    if (!fullName || !email) {
      return res.status(400).json({ success: false, message: 'Full name and email are required' });
    }

    const attendee = await prisma.officialAttendee.upsert({
      where: { eventId_email: { eventId, email } },
      update: { fullName, specialty, laboratoryName },
      create: {
        eventId, fullName, email, specialty, laboratoryName,
        checkedInAt: new Date(), attendanceStatus: 'PRESENT',
      },
    });

    res.status(201).json({ success: true, attendee });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

// DELETE /api/official-attendees/:id
async function remove(req, res) {
  try {
    await prisma.officialAttendee.delete({ where: { id: req.params.id } });
    res.json({ success: true, message: 'Attendee removed' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

module.exports = { getByEvent, manualAdd, remove };
