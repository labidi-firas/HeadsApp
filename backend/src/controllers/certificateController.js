const prisma = require('../config/database');
const crypto = require('crypto');
const { generateCertificate, getTemplates } = require('../services/certificateService');
const { anchorCertificate, verifyCertificate } = require('../services/blockchainService');
const { sendEmail } = require('../config/email');
const { metrics } = require('../middleware/metrics');

function makeCertId() {
  return 'CERT-' + new Date().getFullYear() + '-' + crypto.randomBytes(4).toString('hex').toUpperCase();
}

function makeVerifyToken() {
  return crypto.randomBytes(20).toString('hex');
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

// GET /api/certificates/templates
async function listTemplates(req, res) {
  res.json({ success: true, templates: getTemplates() });
}

// GET /api/certificates/event/:eventId
async function getByEvent(req, res) {
  try {
    const { eventId } = req.params;
    const certs = await prisma.certificate.findMany({
      where: { eventId },
      orderBy: { issuedAt: 'desc' },
    });
    res.json({ success: true, certificates: certs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

// POST /api/certificates/event/:eventId/generate
async function generateBatch(req, res) {
  try {
    const { eventId } = req.params;
    const { templateId = 'classic' } = req.body;

    const event = await prisma.event.findUnique({ where: { id: eventId } });
    if (!event) return res.status(404).json({ success: false, message: 'Event not found' });

    // Get all attendees for this event
    const allAttendees = await prisma.officialAttendee.findMany({ where: { eventId } });

    // Also check which ones actually have a Certificate record (guards against partial failures)
    const existingCerts = await prisma.certificate.findMany({
      where: { eventId },
      select: { officialAttendeeId: true },
    });
    const certifiedIds = new Set(existingCerts.map(c => c.officialAttendeeId).filter(Boolean));

    const attendees = allAttendees.filter(a => !a.certificateGenerated || !certifiedIds.has(a.id));

    // Fix stale certificateGenerated flags (marked true but no certificate exists)
    for (const a of attendees) {
      if (a.certificateGenerated && !certifiedIds.has(a.id)) {
        await prisma.officialAttendee.update({ where: { id: a.id }, data: { certificateGenerated: false } });
      }
    }

    if (attendees.length === 0) {
      return res.json({ success: true, message: 'No eligible attendees (all already have certificates)', created: 0 });
    }

    const eventDate = fmtDate(event.dateDebut);
    const eventLocation = fmtLocation(event.location);
    const results = [];

    for (const attendee of attendees) {
      try {
        const certificateId = makeCertId();
        const verificationToken = makeVerifyToken();

        const { pdfBuffer, pdfHash } = await generateCertificate({
          recipientName:    attendee.fullName,
          specialty:        attendee.specialty || '',
          eventName:        event.nom,
          eventDate,
          eventLocation,
          laboratoryName:   attendee.laboratoryName || '',
          certificateId,
          verificationToken,
          templateId,
        });

        const cert = await prisma.certificate.create({
          data: {
            certificateId,
            verificationToken,
            officialAttendeeId: attendee.id,
            recipientName:      attendee.fullName,
            recipientEmail:     attendee.email,
            specialty:          attendee.specialty,
            laboratoryName:     attendee.laboratoryName,
            eventId,
            eventName:    event.nom,
            eventDate,
            eventLocation,
            templateId,
            pdfHash,
            issuedBy: req.user?.id,
          },
        });

        await prisma.officialAttendee.update({
          where: { id: attendee.id },
          data: { certificateGenerated: true },
        });

        metrics.certificatesGenerated.inc({ template: templateId });
        results.push({ certificateId: cert.id, recipientName: attendee.fullName, status: 'generated' });
      } catch (err) {
        results.push({ recipientName: attendee.fullName, status: 'error', error: err.message });
      }
    }

    res.json({ success: true, created: results.filter(r => r.status === 'generated').length, results });
  } catch (err) {
    console.error('generateBatch:', err);
    res.status(500).json({ success: false, message: err.message });
  }
}

// GET /api/certificates/:id/download
async function download(req, res) {
  try {
    const cert = await prisma.certificate.findUnique({ where: { id: req.params.id } });
    if (!cert) return res.status(404).json({ success: false, message: 'Certificate not found' });

    const isAdmin = req.user?.role === 'ADMIN';
    const isOwner = cert.recipientEmail === req.user?.email;
    if (!isAdmin && !isOwner) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const { pdfBuffer } = await generateCertificate({
      recipientName:    cert.recipientName,
      specialty:        cert.specialty || '',
      eventName:        cert.eventName,
      eventDate:        cert.eventDate,
      eventLocation:    cert.eventLocation || '',
      laboratoryName:   cert.laboratoryName || '',
      certificateId:    cert.certificateId,
      verificationToken: cert.verificationToken,
      templateId:       cert.templateId,
    });

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${cert.certificateId}.pdf"`,
      'Content-Length': pdfBuffer.length,
    });
    res.send(pdfBuffer);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

// Pure async helper — no Express req/res dependency
async function _doSendCertEmail(certId) {
  const cert = await prisma.certificate.findUnique({ where: { id: certId } });
  if (!cert) throw Object.assign(new Error('Certificate not found'), { statusCode: 404 });

  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:8080';
  const verifyUrl = `${frontendUrl}/verify/certificate/${cert.verificationToken}`;

  const { pdfBuffer } = await generateCertificate({
    recipientName:     cert.recipientName,
    specialty:         cert.specialty || '',
    eventName:         cert.eventName,
    eventDate:         cert.eventDate,
    eventLocation:     cert.eventLocation || '',
    laboratoryName:    cert.laboratoryName || '',
    certificateId:     cert.certificateId,
    verificationToken: cert.verificationToken,
    templateId:        cert.templateId,
  });

  const html = buildCertEmailHtml({ cert, verifyUrl });

  const nodemailer = require('nodemailer');
  const emailConfig = process.env.EMAIL_USER
    ? nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASSWORD }, tls: { rejectUnauthorized: false } })
    : { sendMail: async (opts) => { console.log('CERT EMAIL (console):', opts.subject, 'to', opts.to); return {}; } };

  await emailConfig.sendMail({
    from: `HeadsApp <${process.env.EMAIL_USER || 'noreply@headsapp.com'}>`,
    to: cert.recipientEmail,
    subject: `🎓 Your Certificate of Attendance — ${cert.eventName}`,
    html,
    attachments: [{ filename: `${cert.certificateId}.pdf`, content: pdfBuffer, contentType: 'application/pdf' }],
  });

  await prisma.certificate.update({ where: { id: cert.id }, data: { emailedAt: new Date() } });
}

// POST /api/certificates/:id/send-email
async function sendCertificateEmail(req, res) {
  try {
    await _doSendCertEmail(req.params.id);
    res.json({ success: true, message: 'Certificate emailed successfully' });
  } catch (err) {
    console.error('sendCertificateEmail:', err);
    res.status(err.statusCode || 500).json({ success: false, message: err.message });
  }
}

// POST /api/certificates/event/:eventId/send-all
async function sendBatchEmails(req, res) {
  try {
    const { eventId } = req.params;
    const certs = await prisma.certificate.findMany({ where: { eventId, emailedAt: null } });

    let sent = 0;
    for (const cert of certs) {
      try {
        await _doSendCertEmail(cert.id);
        sent++;
      } catch { /* continue on individual failure */ }
    }

    res.json({ success: true, sent, total: certs.length });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

// POST /api/certificates/event/:eventId/anchor
async function anchorToBlockchain(req, res) {
  try {
    const { eventId } = req.params;
    const certs = await prisma.certificate.findMany({
      where: { eventId, blockchainStatus: 'PENDING', pdfHash: { not: null } },
    });

    if (certs.length === 0) {
      return res.json({ success: true, anchored: 0, message: 'No pending certificates to anchor' });
    }

    let anchored = 0;
    for (const cert of certs) {
      try {
        const result = await anchorCertificate({
          certificateId: cert.certificateId,
          pdfHash:       cert.pdfHash,
          recipientName: cert.recipientName,
          eventName:     cert.eventName,
          issuedAt:      cert.issuedAt.toISOString(),
        });

        await prisma.certificate.update({
          where: { id: cert.id },
          data: {
            blockchainStatus:     'ANCHORED',
            blockchainTxHash:     result.txHash,
            blockchainAnchoredAt: new Date(result.anchoredAt),
            blockchainNetwork:    result.network,
            blockchainData:       result.data,
          },
        });
        anchored++;
      } catch (err) {
        await prisma.certificate.update({ where: { id: cert.id }, data: { blockchainStatus: 'FAILED' } });
      }
    }

    res.json({ success: true, anchored, total: certs.length });
  } catch (err) {
    console.error('anchorToBlockchain:', err);
    res.status(500).json({ success: false, message: err.message });
  }
}

// GET /api/certificates/verify/:token  — PUBLIC
async function verify(req, res) {
  try {
    const { token } = req.params;
    const cert = await prisma.certificate.findUnique({ where: { verificationToken: token } });

    if (!cert) {
      return res.status(404).json({ success: false, valid: false, message: 'Certificate not found' });
    }

    const checkResult = verifyCertificate({
      pdfHash:    cert.pdfHash,
      storedHash: cert.pdfHash,
      txHash:     cert.blockchainTxHash,
    });

    res.json({
      success: true,
      valid: checkResult.valid,
      tampered: checkResult.tampered,
      reason: checkResult.reason,
      certificate: {
        certificateId:       cert.certificateId,
        recipientName:       cert.recipientName,
        specialty:           cert.specialty,
        laboratoryName:      cert.laboratoryName,
        eventName:           cert.eventName,
        eventDate:           cert.eventDate,
        eventLocation:       cert.eventLocation,
        issuedAt:            cert.issuedAt,
        blockchainStatus:    cert.blockchainStatus,
        blockchainTxHash:    cert.blockchainTxHash,
        blockchainNetwork:   cert.blockchainNetwork,
        blockchainAnchoredAt: cert.blockchainAnchoredAt,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

// GET /api/certificates/my  — participant
async function getMyCertificates(req, res) {
  try {
    const email = req.user?.email;
    if (!email) return res.status(401).json({ success: false, message: 'Unauthorized' });

    const certs = await prisma.certificate.findMany({
      where: { recipientEmail: email },
      orderBy: { issuedAt: 'desc' },
    });

    res.json({ success: true, certificates: certs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

function buildCertEmailHtml({ cert, verifyUrl }) {
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<style>
body{margin:0;padding:0;font-family:'Segoe UI',Arial,sans-serif;background:#f1f5f9;}
.wrap{max-width:560px;margin:40px auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(15,23,42,.10);}
.hdr{background:linear-gradient(135deg,#1e0a4a 0%,#4c1d95 60%,#7c3aed 100%);padding:32px 36px;}
.hdr h1{margin:0;color:#fff;font-size:22px;font-weight:700;}
.hdr p{margin:6px 0 0;color:#c4b5fd;font-size:13px;}
.strip{background:linear-gradient(90deg,#7c3aed,#a855f7);height:4px;}
.body{padding:32px 36px;}
.body p{color:#374151;font-size:14px;line-height:1.7;margin:0 0 14px;}
.hl{background:#f5f3ff;border-left:4px solid #7c3aed;border-radius:8px;padding:14px 18px;margin:18px 0;}
.hl strong{color:#7c3aed;}
.verify-btn{display:inline-block;background:linear-gradient(135deg,#7c3aed,#a855f7);color:#fff;text-decoration:none;border-radius:10px;padding:12px 28px;font-weight:700;font-size:14px;margin:12px 0;}
.footer{background:#f8fafc;padding:20px 36px;border-top:1px solid #e2e8f0;}
.footer p{color:#94a3b8;font-size:12px;margin:0;}
</style></head><body>
<div class="wrap">
  <div class="hdr"><h1>🎓 Certificate of Attendance</h1><p>HeadsApp — Medical Conference Platform</p></div>
  <div class="strip"></div>
  <div class="body">
    <p>Dear <strong>${cert.recipientName}</strong>,</p>
    <p>Your official certificate of attendance has been issued. Please find your signed certificate attached to this email.</p>
    <div class="hl">
      <div>📅 <span>Event: <strong>${cert.eventName}</strong></span></div>
      <div>🗓️ <span>Date: <strong>${cert.eventDate}</strong></span></div>
      ${cert.laboratoryName ? `<div>🏢 <span>Sponsored by: <strong>${cert.laboratoryName}</strong></span></div>` : ''}
      <div>🔐 <span>Certificate ID: <strong>${cert.certificateId}</strong></span></div>
    </div>
    <p>You can verify the authenticity of your certificate using the button below or by scanning the QR code on the PDF.</p>
    <a href="${verifyUrl}" class="verify-btn">Verify Certificate →</a>
    <p style="font-size:12px;color:#94a3b8;">Or visit: ${verifyUrl}</p>
  </div>
  <div class="footer"><p>Issued by HeadsApp on behalf of the event organizer. This certificate is blockchain-verified.</p></div>
</div>
</body></html>`;
}

module.exports = { listTemplates, getByEvent, generateBatch, download, sendCertificateEmail, sendBatchEmails, anchorToBlockchain, verify, getMyCertificates };
