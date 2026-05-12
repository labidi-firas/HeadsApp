const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');
const crypto = require('crypto');

const TEMPLATES = {
  classic: { name: 'Prestige',  description: 'Navy & gold — formal CME-style with official seal',    preview: '#0B1426' },
  modern:  { name: 'Academy',   description: 'White & deep-blue — university diploma style',         preview: '#1E3A5F' },
  elegant: { name: 'Heritage',  description: 'Cream & gold — traditional scroll with ornate border', preview: '#C9A227' },
};

function getTemplates() {
  return Object.entries(TEMPLATES).map(([id, t]) => ({ id, ...t }));
}

function sha256(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

async function generateCertificate(opts) {
  const {
    recipientName     = '',
    specialty         = '',
    eventName         = '',
    eventDate         = '',
    eventLocation     = '',
    laboratoryName    = '',
    certificateId     = '',
    verificationToken = '',
    templateId        = 'classic',
  } = opts;

  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:8080';
  const verifyUrl   = `${frontendUrl}/verify/certificate/${verificationToken}`;

  const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
    errorCorrectionLevel: 'H',
    margin: 1,
    width: 200,
    color: { dark: '#0B1426', light: '#ffffff' },
  });
  const qrBuffer = Buffer.from(qrDataUrl.replace(/^data:image\/png;base64,/, ''), 'base64');

  const pdfBuffer = await buildPdf({ recipientName, specialty, eventName, eventDate, eventLocation, laboratoryName, certificateId, verifyUrl, qrBuffer, templateId });
  const pdfHash = sha256(pdfBuffer);

  return { pdfBuffer, pdfHash };
}

function buildPdf(opts) {
  const { templateId } = opts;
  if (templateId === 'modern')  return buildAcademyPdf(opts);
  if (templateId === 'elegant') return buildHeritagePdf(opts);
  return buildPrestigePdf(opts);
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function drName(name) {
  const lower = name.toLowerCase();
  if (lower.startsWith('dr') || lower.startsWith('pr')) return name;
  return `Dr. ${name}`;
}

function drawSeal(doc, cx, cy, outerR, goldColor) {
  // Radiating spokes
  for (let i = 0; i < 36; i++) {
    const angle = (i / 36) * Math.PI * 2;
    const inner = outerR - 10;
    const outer = outerR + 2;
    doc
      .moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner)
      .lineTo(cx + Math.cos(angle) * outer, cy + Math.sin(angle) * outer)
      .lineWidth(0.6)
      .strokeColor(goldColor)
      .strokeOpacity(0.55)
      .stroke();
  }
  doc.strokeOpacity(1);

  // Outer ring
  doc.circle(cx, cy, outerR).lineWidth(2).strokeColor(goldColor).stroke();
  // Mid ring
  doc.circle(cx, cy, outerR - 8).lineWidth(0.8).strokeColor(goldColor).strokeOpacity(0.5).stroke();
  doc.strokeOpacity(1);

  // "H" monogram in centre
  const b = 11;
  doc.rect(cx - b - 2, cy - b, 5, b * 2).fill(goldColor);
  doc.rect(cx + b - 3, cy - b, 5, b * 2).fill(goldColor);
  doc.rect(cx - b + 3, cy - 2.5, (b - 3) * 2, 5).fill(goldColor);
}

function cornerBracket(doc, x, y, dir, size, color) {
  const [dx, dy] = dir;
  doc
    .moveTo(x, y + dy * size)
    .lineTo(x, y)
    .lineTo(x + dx * size, y)
    .lineWidth(2.5)
    .strokeColor(color)
    .stroke();
}

function detailRow(doc, label, value, x, y, rowW, labelColor, valueColor) {
  if (!value) return y;
  doc.fontSize(8).font('Helvetica-Bold').fillColor(labelColor)
    .text(label.toUpperCase(), x, y, { characterSpacing: 1.2 });
  doc.fontSize(11.5).font('Helvetica').fillColor(valueColor)
    .text(value, x, y + 13, { width: rowW });
  return doc.y + 14;
}

// ─────────────────────────────────────────────────────────────────────────────
// Template 1 — Prestige (navy + gold, CME style)
// ─────────────────────────────────────────────────────────────────────────────
function buildPrestigePdf(opts) {
  const { recipientName, specialty, eventName, eventDate, eventLocation, laboratoryName, certificateId, verifyUrl, qrBuffer } = opts;

  return new Promise((resolve, reject) => {
    const W = 595.28, H = 841.89;
    const doc = new PDFDocument({ size: 'A4', margin: 0, info: { Title: `Certificate — ${recipientName}`, Author: 'HeadsApp' } });
    const chunks = [];
    doc.on('data', c => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const NAVY   = '#0B1426';
    const GOLD   = '#C9A227';
    const GOLD2  = '#E8C84A';
    const CREAM  = '#FEFCF8';
    const DARK   = '#12243A';
    const MID    = '#3D5068';
    const MUTED  = '#7A8A9A';

    // ── Background
    doc.rect(0, 0, W, H).fill(CREAM);

    // ── Top navy header band
    doc.rect(0, 0, W, 190).fill(NAVY);

    // Gold base stripe of header
    doc.rect(0, 186, W, 7).fill(GOLD);
    doc.rect(0, 190, W, 2).fillOpacity(0.35).fill(GOLD2).fillOpacity(1);

    // ── Seal
    drawSeal(doc, W / 2, 85, 44, GOLD);

    // Platform name
    doc.fontSize(7.5).font('Helvetica').fillColor('#94a3b8')
      .text('HEADSAPP MEDICAL CONFERENCE PLATFORM', 0, 142, { width: W, align: 'center', characterSpacing: 3 });

    doc.fontSize(9.5).font('Helvetica-Bold').fillColor(GOLD2)
      .text('OFFICIAL CERTIFICATE OF ATTENDANCE', 0, 157, { width: W, align: 'center', characterSpacing: 2.5 });

    const issued = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    doc.fontSize(7.5).font('Helvetica').fillColor('#64748b')
      .text(`Issued: ${issued}`, 0, 172, { width: W, align: 'center' });

    // ── Body border
    const PAD = 34;
    doc.rect(PAD, 208, W - PAD * 2, H - 208 - PAD)
      .lineWidth(2).strokeColor(GOLD).stroke();
    doc.rect(PAD + 5, 213, W - (PAD + 5) * 2, H - 213 - (PAD + 5))
      .lineWidth(0.6).strokeColor(GOLD).strokeOpacity(0.3).stroke();
    doc.strokeOpacity(1);

    // Corner brackets inside body
    cornerBracket(doc, PAD,          208,          [1,  1],  22, GOLD);
    cornerBracket(doc, W - PAD,      208,          [-1, 1],  22, GOLD);
    cornerBracket(doc, PAD,          H - PAD,      [1,  -1], 22, GOLD);
    cornerBracket(doc, W - PAD,      H - PAD,      [-1, -1], 22, GOLD);

    // ── Certificate title
    let y = 228;
    doc.fontSize(9).font('Helvetica').fillColor(MUTED)
      .text('CERTIFICATE OF ATTENDANCE', 0, y, { width: W, align: 'center', characterSpacing: 3.5 });
    y += 18;

    // Decorative rule with diamond
    const ruleY = y;
    doc.rect(PAD + 20, ruleY, W / 2 - PAD - 40, 1).fill(GOLD);
    doc.rect(W / 2 + PAD - 18, ruleY, W / 2 - PAD - 40, 1).fill(GOLD);
    doc.rotate(45, { origin: [W / 2, ruleY] })
      .rect(W / 2 - 5, ruleY - 5, 10, 10).fill(GOLD)
      .rotate(-45, { origin: [W / 2, ruleY] });
    y += 22;

    // "This is to certify that"
    doc.fontSize(11.5).font('Helvetica').fillColor(MID)
      .text('This is to certify that', 0, y, { width: W, align: 'center' });
    y += 28;

    // Recipient name
    const name = drName(recipientName);
    doc.fontSize(34).font('Helvetica-Bold').fillColor(NAVY)
      .text(name, 0, y, { width: W, align: 'center' });
    y = doc.y + 6;

    // Triple underline (gold + faded)
    const ulW = Math.min(name.length * 14, 300);
    doc.rect(W / 2 - ulW / 2, y, ulW, 3).fill(GOLD);
    doc.rect(W / 2 - ulW / 2 + 12, y + 5, ulW - 24, 1).fillOpacity(0.25).fill(GOLD).fillOpacity(1);
    y += 18;

    // Specialty badge
    if (specialty) {
      const specW = 230;
      doc.roundedRect(W / 2 - specW / 2, y, specW, 26, 13)
        .lineWidth(1).strokeColor(GOLD).strokeOpacity(0.5).stroke();
      doc.strokeOpacity(1);
      doc.fontSize(11).font('Helvetica-Bold').fillColor(DARK)
        .text(specialty, W / 2 - specW / 2, y + 7, { width: specW, align: 'center' });
      y += 44;
    }

    // Connector text
    doc.fontSize(11).font('Helvetica').fillColor(MID)
      .text('has attended the medical conference', 0, y, { width: W, align: 'center' });
    y += 26;

    // Event name box
    const evBoxW = W - PAD * 2 - 30;
    const evBoxX = PAD + 15;
    doc.roundedRect(evBoxX, y, evBoxW, 54, 6).fill(NAVY);
    doc.fontSize(8).font('Helvetica').fillColor('#94a3b8')
      .text('MEDICAL CONFERENCE', evBoxX, y + 10, { width: evBoxW, align: 'center', characterSpacing: 2 });
    doc.fontSize(17).font('Helvetica-Bold').fillColor('#ffffff')
      .text(eventName, evBoxX, y + 24, { width: evBoxW, align: 'center' });
    y += 68;

    // Detail rows in a ruled box
    const detBoxX = PAD + 20;
    const detBoxW = W - (PAD + 20) * 2;
    const detItems = [];
    if (eventDate)      detItems.push({ label: 'Date',      value: eventDate });
    if (eventLocation)  detItems.push({ label: 'Location',  value: eventLocation });
    if (laboratoryName) detItems.push({ label: 'Sponsored by', value: laboratoryName });

    if (detItems.length) {
      const rowH = 38;
      const boxH = detItems.length * rowH + 16;
      doc.roundedRect(detBoxX, y, detBoxW, boxH, 6)
        .lineWidth(0.8).strokeColor(GOLD).strokeOpacity(0.35).stroke();
      doc.strokeOpacity(1);

      let ry = y + 12;
      detItems.forEach((item, i) => {
        if (i > 0) {
          doc.rect(detBoxX + 16, ry - 6, detBoxW - 32, 0.5)
            .fillOpacity(0.15).fill(MUTED).fillOpacity(1);
        }
        doc.fontSize(7.5).font('Helvetica-Bold').fillColor(GOLD)
          .text(item.label.toUpperCase(), detBoxX + 16, ry, { characterSpacing: 1.5 });
        doc.fontSize(11).font('Helvetica').fillColor(DARK)
          .text(item.value, detBoxX + 16, ry + 12, { width: detBoxW - 32 });
        ry += rowH;
      });
      y += boxH + 18;
    }

    // ── Signature zone
    const sigY = H - 178;
    doc.rect(PAD + 20, sigY, W - (PAD + 20) * 2, 0.7)
      .fillOpacity(0.18).fill(MUTED).fillOpacity(1);

    const sigPositions = [
      { x: PAD + 30,           label: 'Event Organizer' },
      { x: W / 2 - 80,         label: 'Medical Committee' },
      { x: W - PAD - 185,      label: 'HeadsApp Administrator' },
    ];
    sigPositions.forEach(({ x, label }) => {
      doc.rect(x, sigY + 28, 140, 0.8).fill(MUTED);
      doc.fontSize(8).font('Helvetica').fillColor(MUTED)
        .text(label, x, sigY + 34, { width: 140, align: 'center' });
    });

    // ── QR + footer band
    const footerY = H - 115;
    doc.rect(0, footerY, W, H - footerY).fill(NAVY);
    doc.rect(0, footerY, W, 2).fill(GOLD);

    const qrSize = 74;
    const qrX = W / 2 - qrSize / 2;
    doc.image(qrBuffer, qrX, footerY + 8, { width: qrSize, height: qrSize });

    // Footer text left
    doc.fontSize(7).font('Helvetica').fillColor('#94a3b8')
      .text('CERTIFICATE ID', PAD + 10, footerY + 14, { characterSpacing: 1 });
    doc.fontSize(8.5).font('Helvetica-Bold').fillColor('#e2e8f0')
      .text(certificateId, PAD + 10, footerY + 26);
    doc.fontSize(7).font('Helvetica').fillColor('#64748b')
      .text('VERIFY ONLINE', PAD + 10, footerY + 44, { characterSpacing: 1 });
    doc.fontSize(7.5).font('Helvetica').fillColor('#94a3b8')
      .text(verifyUrl, PAD + 10, footerY + 55, { width: qrX - PAD - 20 });

    // Footer text right
    doc.fontSize(7).font('Helvetica').fillColor('#94a3b8')
      .text('AUTHENTICITY', qrX + qrSize + 14, footerY + 14, { characterSpacing: 1 });
    doc.fontSize(7.5).font('Helvetica').fillColor('#64748b')
      .text('This certificate is digitally signed\nand blockchain-verified. Any\nalteration renders it invalid.', qrX + qrSize + 14, footerY + 26, { width: W - PAD - qrX - qrSize - 14 });

    doc.end();
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Template 2 — Academy (white + deep blue + teal, diploma style)
// ─────────────────────────────────────────────────────────────────────────────
function buildAcademyPdf(opts) {
  const { recipientName, specialty, eventName, eventDate, eventLocation, laboratoryName, certificateId, verifyUrl, qrBuffer } = opts;

  return new Promise((resolve, reject) => {
    const W = 595.28, H = 841.89;
    const doc = new PDFDocument({ size: 'A4', margin: 0, info: { Title: `Certificate — ${recipientName}`, Author: 'HeadsApp' } });
    const chunks = [];
    doc.on('data', c => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const BLUE    = '#1E3A5F';
    const TEAL    = '#0891B2';
    const GOLD    = '#C9A227';
    const WHITE   = '#FFFFFF';
    const OFFWHITE = '#F8FAFC';
    const DARK    = '#0F172A';
    const MID     = '#334155';
    const MUTED   = '#94A3B8';

    // ── Background
    doc.rect(0, 0, W, H).fill(WHITE);

    // Left accent column
    doc.rect(0, 0, 18, H).fill(BLUE);
    doc.rect(18, 0, 4, H).fill(TEAL);

    // Top header band
    doc.rect(22, 0, W - 22, 165).fill(BLUE);

    // Subtle diagonal stripe in header
    for (let i = 0; i < 8; i++) {
      const sx = 300 + i * 38;
      doc.moveTo(sx, 0).lineTo(sx + 100, 165)
        .lineWidth(28).strokeColor('#1a3354').strokeOpacity(0.5).stroke();
    }
    doc.strokeOpacity(1);

    // Teal accent bar at header bottom
    doc.rect(22, 161, W - 22, 6).fill(TEAL);

    // ── Seal (left of header)
    drawSeal(doc, 90, 80, 38, GOLD);

    // Platform branding (right of seal)
    doc.fontSize(22).font('Helvetica-Bold').fillColor(WHITE)
      .text('HeadsApp', 148, 52, { continued: true })
      .font('Helvetica').fillColor(TEAL).text('  Medical Platform');
    doc.fontSize(8.5).font('Helvetica').fillColor('#7DD3FC')
      .text('OFFICIAL CERTIFICATE OF ATTENDANCE', 148, 82, { characterSpacing: 2.5 });

    const issued = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    doc.fontSize(8).font('Helvetica').fillColor('#64748b')
      .text(`Issued: ${issued}`, 148, 100);

    // Header bottom chip
    doc.roundedRect(W - 140, 20, 112, 28, 14).fill('rgba(8,145,178,0.25)');
    doc.fontSize(9).font('Helvetica-Bold').fillColor('#7DD3FC')
      .text('OFFICIAL', W - 120, 30, { characterSpacing: 2 });

    // ── Body
    let y = 190;

    // Certificate title
    doc.fontSize(10).font('Helvetica').fillColor(MUTED)
      .text('CERTIFICATE  OF  ATTENDANCE', 40, y, { characterSpacing: 3 });
    y += 30;

    // Recipient
    doc.fontSize(11).font('Helvetica').fillColor(MID).text('Awarded to', 40, y);
    y += 22;

    const name = drName(recipientName);
    doc.fontSize(36).font('Helvetica-Bold').fillColor(DARK)
      .text(name, 40, y, { width: W - 80 });
    y = doc.y + 4;

    // Bold teal bar under name
    doc.rect(40, y, 72, 5).fill(TEAL);
    doc.rect(116, y + 1, 36, 3).fillOpacity(0.35).fill(TEAL).fillOpacity(1);
    y += 22;

    // Specialty pill
    if (specialty) {
      doc.roundedRect(40, y, 240, 28, 14).fill('#EFF6FF');
      doc.roundedRect(40, y, 240, 28, 14).lineWidth(1.5).strokeColor(TEAL).strokeOpacity(0.3).stroke();
      doc.strokeOpacity(1);
      doc.fontSize(11).font('Helvetica-Bold').fillColor(BLUE)
        .text(specialty, 54, y + 8);
      y += 48;
    }

    doc.fontSize(11).font('Helvetica').fillColor(MID)
      .text('for successfully attending the medical conference', 40, y);
    y += 28;

    // Event name — large shaded box
    doc.rect(40, y, W - 80, 62).fill(OFFWHITE);
    doc.rect(40, y, 6, 62).fill(TEAL);
    doc.fontSize(8).font('Helvetica-Bold').fillColor(MUTED)
      .text('CONFERENCE', 56, y + 12, { characterSpacing: 2 });
    doc.fontSize(18).font('Helvetica-Bold').fillColor(DARK)
      .text(eventName, 56, y + 26, { width: W - 120 });
    y += 78;

    // Detail cards in a 2-column grid
    const detItems = [];
    if (eventDate)      detItems.push({ label: 'Date',        value: eventDate });
    if (eventLocation)  detItems.push({ label: 'Location',    value: eventLocation });
    if (laboratoryName) detItems.push({ label: 'Sponsored by',value: laboratoryName });

    detItems.forEach((item) => {
      doc.rect(40, y, W - 80, 42).fill(OFFWHITE);
      doc.rect(40, y, 4, 42).fill(TEAL).fillOpacity(0.45).fill(TEAL).fillOpacity(1);
      doc.fontSize(7.5).font('Helvetica-Bold').fillColor(TEAL)
        .text(item.label.toUpperCase(), 54, y + 8, { characterSpacing: 1.5 });
      doc.fontSize(12).font('Helvetica').fillColor(DARK)
        .text(item.value, 54, y + 20, { width: W - 108 });
      y += 50;
    });

    y += 10;

    // ── Signatures
    const sigY = H - 160;
    doc.rect(40, sigY, W - 80, 0.7).fill('#E2E8F0');

    [
      { x: 50,       label: 'Event Organizer' },
      { x: W/2 - 90, label: 'Medical Committee' },
      { x: W - 240,  label: 'HeadsApp Administrator' },
    ].forEach(({ x, label }) => {
      doc.rect(x, sigY + 32, 148, 0.8).fill('#CBD5E1');
      doc.fontSize(8.5).font('Helvetica').fillColor(MUTED)
        .text(label, x, sigY + 40, { width: 148, align: 'center' });
    });

    // ── Footer
    doc.rect(0, H - 85, W, 85).fill(BLUE);
    doc.rect(0, H - 85, W, 3).fill(TEAL);

    const qrSize = 64;
    doc.image(qrBuffer, W - qrSize - 40, H - qrSize - 12, { width: qrSize, height: qrSize });

    doc.fontSize(7).font('Helvetica').fillColor('#64748b')
      .text('CERTIFICATE ID', 40, H - 70, { characterSpacing: 1.2 });
    doc.fontSize(9).font('Helvetica-Bold').fillColor('#CBD5E1')
      .text(certificateId, 40, H - 58);
    doc.fontSize(7).font('Helvetica').fillColor('#64748b')
      .text(`Verify: ${verifyUrl}`, 40, H - 44, { width: W - qrSize - 100 });
    doc.fontSize(7).font('Helvetica').fillColor('#475569')
      .text('Blockchain-verified  •  Scan QR to authenticate', 40, H - 28);

    doc.end();
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Template 3 — Heritage (cream + ornate gold, traditional scroll)
// ─────────────────────────────────────────────────────────────────────────────
function buildHeritagePdf(opts) {
  const { recipientName, specialty, eventName, eventDate, eventLocation, laboratoryName, certificateId, verifyUrl, qrBuffer } = opts;

  return new Promise((resolve, reject) => {
    const W = 595.28, H = 841.89;
    const doc = new PDFDocument({ size: 'A4', margin: 0, info: { Title: `Certificate — ${recipientName}`, Author: 'HeadsApp' } });
    const chunks = [];
    doc.on('data', c => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const GOLD    = '#B8870C';
    const GOLD2   = '#D4AF37';
    const GOLD3   = '#F0D060';
    const IVORY   = '#FFFDF0';
    const DARK    = '#1A1209';
    const BROWN   = '#5C3D11';
    const MID     = '#6B5230';
    const MUTED   = '#A08050';

    // ── Background: warm ivory with subtle pattern
    doc.rect(0, 0, W, H).fill(IVORY);

    // Faint grid watermark
    for (let gx = 0; gx < W; gx += 24) {
      doc.moveTo(gx, 0).lineTo(gx, H).lineWidth(0.15).strokeColor(GOLD2).strokeOpacity(0.08).stroke();
    }
    for (let gy = 0; gy < H; gy += 24) {
      doc.moveTo(0, gy).lineTo(W, gy).lineWidth(0.15).strokeColor(GOLD2).strokeOpacity(0.08).stroke();
    }
    doc.strokeOpacity(1);

    // ── Multiple nested borders
    doc.rect(16, 16, W - 32, H - 32).lineWidth(3.5).strokeColor(GOLD).stroke();
    doc.rect(22, 22, W - 44, H - 44).lineWidth(1).strokeColor(GOLD2).stroke();
    doc.rect(28, 28, W - 56, H - 56).lineWidth(0.4).strokeColor(GOLD3).strokeOpacity(0.5).stroke();
    doc.strokeOpacity(1);

    // Corner rosettes (circles at each corner)
    [[22, 22], [W - 22, 22], [22, H - 22], [W - 22, H - 22]].forEach(([cx, cy]) => {
      doc.circle(cx, cy, 8).fill(GOLD);
      doc.circle(cx, cy, 5).fill(IVORY);
      doc.circle(cx, cy, 2.5).fill(GOLD2);
    });

    // Top / bottom gold bands inside border
    doc.rect(30, 44, W - 60, 10).fill(GOLD2);
    doc.rect(30, 46, W - 60, 6).fill(GOLD3).fillOpacity(0.5).fill(GOLD3).fillOpacity(1);
    doc.rect(30, H - 54, W - 60, 10).fill(GOLD2);
    doc.rect(30, H - 52, W - 60, 6).fill(GOLD3).fillOpacity(0.5).fill(GOLD3).fillOpacity(1);

    // ── Seal at top centre
    drawSeal(doc, W / 2, 96, 46, GOLD);

    let y = 158;

    // Org name
    doc.fontSize(8).font('Helvetica').fillColor(MUTED)
      .text('HEADSAPP MEDICAL CONFERENCE PLATFORM', 0, y, { width: W, align: 'center', characterSpacing: 3 });
    y += 18;

    // Decorative rule
    const ruleY2 = y;
    doc.rect(50, ruleY2, W / 2 - 80, 0.8).fill(GOLD);
    doc.rect(W / 2 + 30, ruleY2, W / 2 - 80, 0.8).fill(GOLD);
    doc.circle(W / 2, ruleY2, 5).fill(GOLD);
    y += 16;

    // Certificate title
    doc.fontSize(29).font('Helvetica-Bold').fillColor(DARK)
      .text('Certificate of Attendance', 0, y, { width: W, align: 'center' });
    y += 46;

    // Double rule
    doc.rect(50, y, W - 100, 1.5).fill(GOLD2);
    doc.rect(50, y + 4, W - 100, 0.5).fillOpacity(0.3).fill(GOLD2).fillOpacity(1);
    y += 20;

    doc.fontSize(12).font('Helvetica').fillColor(MID)
      .text('This is to proudly certify that', 0, y, { width: W, align: 'center' });
    y += 30;

    // Recipient name
    const name = drName(recipientName);
    doc.fontSize(36).font('Helvetica-Bold').fillColor(DARK)
      .text(name, 0, y, { width: W, align: 'center' });
    y = doc.y + 8;

    // Gold underline
    const ulW2 = Math.min(name.length * 14 + 40, 320);
    doc.rect(W / 2 - ulW2 / 2, y, ulW2, 3).fill(GOLD);
    doc.rect(W / 2 - ulW2 / 2 + 16, y + 5, ulW2 - 32, 1).fillOpacity(0.25).fill(GOLD2).fillOpacity(1);
    y += 20;

    if (specialty) {
      doc.fontSize(14).font('Helvetica').fillColor(BROWN)
        .text(specialty, 0, y, { width: W, align: 'center' });
      y += 28;
    }

    // Mid rule
    doc.rect(80, y, W - 160, 0.8).fillOpacity(0.3).fill(GOLD2).fillOpacity(1);
    y += 18;

    doc.fontSize(12).font('Helvetica').fillColor(MID)
      .text('has attended the medical conference', 0, y, { width: W, align: 'center' });
    y += 28;

    // Event name — gold-framed box
    doc.roundedRect(60, y, W - 120, 56, 0).fill('#FDFAEB');
    doc.rect(60, y, W - 120, 56).lineWidth(1.5).strokeColor(GOLD2).stroke();
    doc.rect(60, y, 4, 56).fill(GOLD);
    doc.rect(W - 64, y, 4, 56).fill(GOLD);
    doc.fontSize(8.5).font('Helvetica').fillColor(MUTED)
      .text('MEDICAL CONFERENCE', 64, y + 10, { width: W - 128, align: 'center', characterSpacing: 2 });
    doc.fontSize(17).font('Helvetica-Bold').fillColor(DARK)
      .text(eventName, 68, y + 26, { width: W - 136, align: 'center' });
    y += 72;

    // Detail grid
    const detItems = [];
    if (eventDate)      detItems.push({ label: 'Date',        value: eventDate });
    if (eventLocation)  detItems.push({ label: 'Location',    value: eventLocation });
    if (laboratoryName) detItems.push({ label: 'Sponsored by',value: laboratoryName });

    if (detItems.length) {
      const detY0 = y;
      const colW = (W - 160) / detItems.length;
      detItems.forEach((item, i) => {
        const cx = 80 + i * colW;
        if (i > 0) {
          doc.rect(cx - 1, detY0, 0.8, 52).fillOpacity(0.2).fill(GOLD2).fillOpacity(1);
        }
        doc.fontSize(7.5).font('Helvetica-Bold').fillColor(GOLD)
          .text(item.label.toUpperCase(), cx + 4, detY0, { width: colW - 8, align: 'center', characterSpacing: 1.2 });
        doc.fontSize(10.5).font('Helvetica').fillColor(DARK)
          .text(item.value, cx + 4, detY0 + 16, { width: colW - 8, align: 'center' });
      });
      y += 70;
    }

    // ── Signature zone
    const sigY = H - 180;
    doc.rect(50, sigY, W - 100, 0.8).fill(GOLD2);

    [
      { x: 60,       label: 'Event Organizer' },
      { x: W/2 - 80, label: 'Medical Committee' },
      { x: W - 220,  label: 'HeadsApp Administrator' },
    ].forEach(({ x, label }) => {
      doc.rect(x, sigY + 30, 140, 0.8).fill(GOLD2);
      doc.fontSize(8.5).font('Helvetica').fillColor(MUTED)
        .text(label, x, sigY + 38, { width: 140, align: 'center' });
    });

    // ── QR + footer
    const qrSize = 70;
    doc.image(qrBuffer, W / 2 - qrSize / 2, H - 108, { width: qrSize, height: qrSize });
    doc.fontSize(6.5).font('Helvetica').fillColor(MUTED)
      .text('SCAN TO VERIFY', W / 2 - qrSize / 2, H - 33, { width: qrSize, align: 'center', characterSpacing: 1.5 });

    doc.fontSize(7).font('Helvetica').fillColor(MUTED)
      .text(`${certificateId}   •   ${verifyUrl}`, 0, H - 21, { width: W, align: 'center' });

    doc.end();
  });
}

module.exports = { generateCertificate, getTemplates, sha256 };
