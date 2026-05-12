const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');

/**
 * Generate a professional participant badge as a PDF Buffer.
 *
 * @param {Object} opts
 * @param {string} opts.prenom
 * @param {string} opts.nom
 * @param {string} opts.email
 * @param {string} opts.specialite
 * @param {string} opts.eventName
 * @param {string} opts.eventDate
 * @param {string} opts.eventLocation
 * @param {string} opts.laboratoryName
 * @param {string} opts.priseEnChargeId
 * @returns {Promise<Buffer>}
 */
async function generateBadge(opts) {
  const {
    prenom = '',
    nom = '',
    email = '',
    specialite = '',
    eventName = '',
    eventDate = '',
    eventLocation = '',
    laboratoryName = '',
    priseEnChargeId = '',
    qrToken = '',
  } = opts;

  // QR encodes the JWT check-in token so the scanner can verify it
  const qrPayload = qrToken || JSON.stringify({ id: priseEnChargeId, name: `${prenom} ${nom}`, email, event: eventName });

  const qrDataUrl = await QRCode.toDataURL(qrPayload, {
    errorCorrectionLevel: 'H',
    margin: 1,
    width: 200,
    color: { dark: '#0f172a', light: '#ffffff' },
  });
  const qrBuffer = Buffer.from(qrDataUrl.replace(/^data:image\/png;base64,/, ''), 'base64');

  return new Promise((resolve, reject) => {
    // A6 landscape: 148mm × 105mm → 419.5 × 297.6 pt (1mm = 2.8346 pt)
    const W = 419.5;
    const H = 297.6;

    const doc = new PDFDocument({
      size: [W, H],
      margin: 0,
      info: {
        Title: `Badge — ${prenom} ${nom}`,
        Author: 'HeadsApp',
        Subject: eventName,
      },
    });

    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // ── Background ─────────────────────────────────────────────────────────
    // Left dark panel (60% width)
    const panelW = W * 0.60;
    doc.rect(0, 0, panelW, H).fill('#0f172a');

    // Right white panel
    doc.rect(panelW, 0, W - panelW, H).fill('#ffffff');

    // Accent stripe between panels
    doc.rect(panelW - 3, 0, 6, H).fill('#0891b2');

    // Decorative circle blobs on left panel
    doc.circle(20, H * 0.15, 55).fillOpacity(0.06).fill('#0891b2');
    doc.circle(panelW - 30, H * 0.85, 40).fillOpacity(0.07).fill('#7c3aed');
    doc.circle(panelW * 0.5, -20, 60).fillOpacity(0.05).fill('#38bdf8');
    doc.fillOpacity(1);

    // ── LEFT PANEL ─────────────────────────────────────────────────────────
    const leftPad = 28;
    let y = 28;

    // "HEADSAPP" badge header
    doc.fontSize(7).font('Helvetica').fillColor('#64748b')
      .text('VALIDATED BADGE', leftPad, y, { characterSpacing: 2.5 });

    // Cyan divider
    y += 14;
    doc.rect(leftPad, y, 32, 2).fill('#0891b2');

    // Full name
    y += 12;
    const fullName = `${prenom} ${nom}`.toUpperCase();
    doc.fontSize(22).font('Helvetica-Bold').fillColor('#ffffff')
      .text(fullName, leftPad, y, { width: panelW - leftPad * 2, lineGap: 2 });

    y = doc.y + 10;

    // Specialty pill
    doc.roundedRect(leftPad, y, 180, 20, 10).fill('rgba(8,145,178,0.18)');
    doc.fontSize(9).font('Helvetica').fillColor('#38bdf8')
      .text(specialite || 'Medical Specialist', leftPad + 10, y + 5, { width: 160 });

    y += 30;

    // Email row
    doc.fontSize(9).font('Helvetica').fillColor('#94a3b8')
      .text('✉  ' + (email || '—'), leftPad, y, { width: panelW - leftPad * 2 });
    y += 16;

    // Separator line
    doc.rect(leftPad, y, panelW - leftPad * 2 - 14, 0.5).fillOpacity(0.15).fill('#94a3b8').fillOpacity(1);
    y += 12;

    // Event name
    doc.fontSize(8).font('Helvetica-Bold').fillColor('#7dd3fc')
      .text('EVENT', leftPad, y, { characterSpacing: 1.5 });
    y += 12;
    doc.fontSize(12).font('Helvetica-Bold').fillColor('#ffffff')
      .text(eventName || '—', leftPad, y, { width: panelW - leftPad * 2 - 14 });
    y = doc.y + 8;

    // Date and location
    if (eventDate) {
      doc.fontSize(9).font('Helvetica').fillColor('#64748b')
        .text('Date: ', leftPad, y, { continued: true })
        .fillColor('#94a3b8').text(eventDate);
      y = doc.y + 4;
    }
    if (eventLocation) {
      doc.fontSize(9).font('Helvetica').fillColor('#64748b')
        .text('Location: ', leftPad, y, { continued: true })
        .fillColor('#94a3b8').text(eventLocation, { width: panelW - leftPad * 2 - 14 });
      y = doc.y + 8;
    }

    // Sponsored-by footer
    y = H - 30;
    doc.rect(leftPad, y, panelW - leftPad * 2 - 14, 0.5).fillOpacity(0.15).fill('#94a3b8').fillOpacity(1);
    doc.fontSize(7.5).font('Helvetica').fillColor('#475569')
      .text('Sponsored by  ', leftPad, y + 8, { continued: true })
      .fillColor('#38bdf8').font('Helvetica-Bold')
      .text(laboratoryName || '—');

    // ── RIGHT PANEL ────────────────────────────────────────────────────────
    const rightX = panelW + 12;
    const rightW = W - panelW - 12;

    // QR code image
    const qrSize = 110;
    const qrX = rightX + (rightW - qrSize) / 2;
    const qrY = (H - qrSize) / 2 - 18;
    doc.image(qrBuffer, qrX, qrY, { width: qrSize, height: qrSize });

    // Border around QR
    doc.rect(qrX - 4, qrY - 4, qrSize + 8, qrSize + 8)
      .lineWidth(1.5).strokeColor('#e2e8f0').stroke();

    // "SCAN TO VERIFY" label below QR
    doc.fontSize(7).font('Helvetica').fillColor('#64748b')
      .text('SCAN TO VERIFY', qrX - 4, qrY + qrSize + 10, {
        width: qrSize + 8, align: 'center', characterSpacing: 1.5,
      });

    // HeadsApp branding top-right
    doc.fontSize(13).font('Helvetica-Bold').fillColor('#0891b2')
      .text('Heads', rightX, 22, { continued: true })
      .fillColor('#0f172a').text('App');

    // Badge ID bottom-right
    doc.fontSize(6.5).font('Helvetica').fillColor('#cbd5e1')
      .text(`ID: ${priseEnChargeId.slice(0, 8).toUpperCase()}`, rightX, H - 22, {
        width: rightW - 6, align: 'center',
      });

    doc.end();
  });
}

module.exports = { generateBadge };
