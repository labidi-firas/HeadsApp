const prisma = require('../config/database');

/**
 * Event Controller — all business logic inlined
 */

// ─── Helpers ──────────────────────────────────────────────────────────────────

function validateEventData(data, isUpdate = false) {
  const errors = [];
  const { nom, dateDebut, dateFin, capacity } = data;

  if (!isUpdate) {
    if (!nom || !nom.trim()) errors.push('Event name (nom) is required');
    if (!dateDebut) errors.push('Start date (dateDebut) is required');
    if (!dateFin) errors.push('End date (dateFin) is required');
  }

  if (nom && (nom.trim().length < 3 || nom.trim().length > 200)) {
    errors.push('Name must be between 3 and 200 characters');
  }
  if (dateDebut && dateFin && new Date(dateDebut) >= new Date(dateFin)) {
    errors.push('End date must be after start date');
  }
  if (capacity !== undefined && capacity !== null && (capacity < 1 || capacity > 10000)) {
    errors.push('Capacity must be between 1 and 10,000');
  }

  return { isValid: errors.length === 0, errors };
}

// ─── POST /api/events ─────────────────────────────────────────────────────────

exports.createEvent = async (req, res) => {
  try {
    const validation = validateEventData(req.body);
    if (!validation.isValid) {
      return res.status(400).json({ success: false, message: validation.errors.join('. ') });
    }

    const {
      nom, slug, description, status,
      dateDebut, dateFin,
      image, imageForm,
      association, contactPhoneNumber, contactEmail,
      location, metadata, capacity,
      prix, nbrNuites, nbrDiners, programme,
    } = req.body;

    const event = await prisma.event.create({
      data: {
        nom: nom.trim(),
        slug: slug?.trim() || null,
        description: description?.trim() || null,
        status: status || 'DRAFT',
        dateDebut: new Date(dateDebut),
        dateFin: new Date(dateFin),
        image: image || null,
        imageForm: imageForm || null,
        association: association?.trim() || null,
        contactPhoneNumber: contactPhoneNumber?.trim() || null,
        contactEmail: contactEmail?.trim() || null,
        location: location || null,
        metadata: metadata || null,
        capacity: capacity || null,
        prix: prix != null ? parseFloat(prix) : null,
        nbrNuites: nbrNuites != null ? parseInt(nbrNuites) : null,
        nbrDiners: nbrDiners != null ? parseInt(nbrDiners) : null,
        programme: programme?.trim() || null,
        createdById: req.user?.id || null,
      },
    });

    console.log('✅ [EventController] Event created:', event.id);
    res.status(201).json({ success: true, message: 'Event created successfully', data: event });
  } catch (error) {
    console.error('❌ [EventController] Create event error:', error.message);
    res.status(400).json({ success: false, message: error.message });
  }
};

// ─── GET /api/events ──────────────────────────────────────────────────────────

exports.getAllEvents = async (req, res) => {
  try {
    const {
      search, status,
      limit = 50, offset = 0,
      sortBy = 'dateDebut', sortOrder = 'desc',
    } = req.query;

    const where = {};

    if (search && search.trim()) {
      const s = search.trim();
      where.OR = [
        { nom: { contains: s, mode: 'insensitive' } },
        { description: { contains: s, mode: 'insensitive' } },
        { association: { contains: s, mode: 'insensitive' } },
      ];
    }
    if (status && status !== 'all') where.status = status;

    const total = await prisma.event.count({ where });
    const events = await prisma.event.findMany({
      where,
      orderBy: { [sortBy]: sortOrder },
      skip: parseInt(offset),
      take: parseInt(limit),
    });

    // Attach registration counts
    const eventsWithCounts = await Promise.all(
      events.map(async (event) => {
        const participantCount = await prisma.eventRegistration.count({
          where: { eventId: event.id },
        });
        return { ...event, participantCount };
      })
    );

    res.status(200).json({
      success: true,
      data: { events: eventsWithCounts, total, limit: parseInt(limit), offset: parseInt(offset) },
    });
  } catch (error) {
    console.error('❌ [EventController] Get events error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── GET /api/events/stats ────────────────────────────────────────────────────

exports.getEventStats = async (req, res) => {
  try {
    const [total, draft, published, cancelled, completed] = await Promise.all([
      prisma.event.count(),
      prisma.event.count({ where: { status: 'DRAFT' } }),
      prisma.event.count({ where: { status: 'PUBLISHED' } }),
      prisma.event.count({ where: { status: 'CANCELLED' } }),
      prisma.event.count({ where: { status: 'COMPLETED' } }),
    ]);
    const totalRegistrations = await prisma.eventRegistration.count();

    res.status(200).json({
      success: true,
      data: { total, draft, published, cancelled, completed, totalRegistrations },
    });
  } catch (error) {
    console.error('❌ [EventController] Get stats error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── GET /api/events/:id ──────────────────────────────────────────────────────

exports.getEventById = async (req, res) => {
  try {
    const event = await prisma.event.findUnique({ where: { id: req.params.id } });

    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    const participantCount = await prisma.eventRegistration.count({
      where: { eventId: event.id },
    });

    res.status(200).json({ success: true, data: { ...event, participantCount } });
  } catch (error) {
    console.error('❌ [EventController] Get event error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── PUT /api/events/:id ──────────────────────────────────────────────────────

exports.updateEvent = async (req, res) => {
  try {
    const { id } = req.params;

    const existing = await prisma.event.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    const validation = validateEventData(req.body, true);
    if (!validation.isValid) {
      return res.status(400).json({ success: false, message: validation.errors.join('. ') });
    }

    const {
      nom, slug, description, status,
      dateDebut, dateFin,
      image, imageForm,
      association, contactPhoneNumber, contactEmail,
      location, metadata, capacity,
      prix, nbrNuites, nbrDiners, programme,
    } = req.body;

    const data = {};
    if (nom !== undefined) data.nom = nom.trim();
    if (slug !== undefined) data.slug = slug?.trim() || null;
    if (description !== undefined) data.description = description?.trim() || null;
    if (status !== undefined) data.status = status;
    if (dateDebut !== undefined) data.dateDebut = new Date(dateDebut);
    if (dateFin !== undefined) data.dateFin = new Date(dateFin);
    if (image !== undefined) data.image = image || null;
    if (imageForm !== undefined) data.imageForm = imageForm || null;
    if (association !== undefined) data.association = association?.trim() || null;
    if (contactPhoneNumber !== undefined) data.contactPhoneNumber = contactPhoneNumber?.trim() || null;
    if (contactEmail !== undefined) data.contactEmail = contactEmail?.trim() || null;
    if (location !== undefined) data.location = location || null;
    if (metadata !== undefined) data.metadata = metadata || null;
    if (capacity !== undefined) data.capacity = capacity || null;
    if (prix !== undefined) data.prix = prix != null ? parseFloat(prix) : null;
    if (nbrNuites !== undefined) data.nbrNuites = nbrNuites != null ? parseInt(nbrNuites) : null;
    if (nbrDiners !== undefined) data.nbrDiners = nbrDiners != null ? parseInt(nbrDiners) : null;
    if (programme !== undefined) data.programme = programme?.trim() || null;

    const updatedEvent = await prisma.event.update({ where: { id }, data });

    console.log('✅ [EventController] Event updated:', id);
    res.status(200).json({ success: true, message: 'Event updated successfully', data: updatedEvent });
  } catch (error) {
    console.error('❌ [EventController] Update event error:', error.message);
    res.status(400).json({ success: false, message: error.message });
  }
};

// ─── DELETE /api/events/:id ───────────────────────────────────────────────────

exports.deleteEvent = async (req, res) => {
  try {
    const { id } = req.params;

    const existing = await prisma.event.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    await prisma.eventRegistration.deleteMany({ where: { eventId: id } });
    await prisma.event.delete({ where: { id } });

    console.log('✅ [EventController] Event deleted:', id);
    res.status(200).json({ success: true, message: 'Event deleted successfully' });
  } catch (error) {
    console.error('❌ [EventController] Delete event error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── POST /api/events/update-statuses ────────────────────────────────────────

exports.updateEventStatuses = async (req, res) => {
  try {
    const now = new Date();

    // Mark past events as COMPLETED
    await prisma.event.updateMany({
      where: { dateFin: { lt: now }, status: { notIn: ['COMPLETED', 'CANCELLED'] } },
      data: { status: 'COMPLETED' },
    });

    console.log('✅ [EventController] Event statuses updated');
    res.status(200).json({ success: true, message: 'Event statuses updated successfully' });
  } catch (error) {
    console.error('❌ [EventController] Update statuses error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};
