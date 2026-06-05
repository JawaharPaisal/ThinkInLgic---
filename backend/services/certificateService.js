/**
 * certificateService.js
 * Generates a professional A4 PDF certificate using PDFKit.
 * Includes border, decorative lines, QR code, signature area, and unique ID.
 */

const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');
const crypto = require('crypto');
const Certificate = require('../models/Certificate');
const CertificateTemplate = require('../models/CertificateTemplate');
const User = require('../models/User');
const Course = require('../models/Course');

// ── Colours ────────────────────────────────────────────────────────────────────
const C = {
  navy:    '#0f172a',
  blue:    '#1e40af',
  blue2:   '#2563eb',
  gold:    '#b8860b',
  gold2:   '#daa520',
  silver:  '#94a3b8',
  light:   '#eff6ff',
  white:   '#ffffff',
  muted:   '#64748b',
};

// ── Helpers ────────────────────────────────────────────────────────────────────

/** Draw an outer decorative double-border frame */
const drawFrame = (doc) => {
  const W = doc.page.width;
  const H = doc.page.height;
  const m1 = 24, m2 = 34;

  // Outer thick border
  doc.save()
    .rect(m1, m1, W - m1 * 2, H - m1 * 2)
    .lineWidth(4)
    .strokeColor(C.blue)
    .stroke()
    .restore();

  // Inner thin border
  doc.save()
    .rect(m2, m2, W - m2 * 2, H - m2 * 2)
    .lineWidth(1)
    .strokeColor(C.gold)
    .stroke()
    .restore();

  // Corner diamonds
  const corners = [
    [m1, m1], [W - m1, m1],
    [m1, H - m1], [W - m1, H - m1],
  ];
  corners.forEach(([cx, cy]) => {
    doc.save()
      .translate(cx, cy)
      .path('M 0 -6 L 6 0 L 0 6 L -6 0 Z')
      .fillColor(C.gold)
      .fill()
      .restore();
  });
};

/** Draw the ThinkInLogic header logo area */
const drawHeader = (doc) => {
  const W = doc.page.width;

  // Platform name
  doc.save()
    .fontSize(11)
    .font('Helvetica-Bold')
    .fillColor(C.blue2)
    .text('THINKINLOGIC', 0, 56, { align: 'center', width: W, characterSpacing: 4 })
    .restore();

  // Subtitle tag
  doc.save()
    .fontSize(8)
    .font('Helvetica')
    .fillColor(C.silver)
    .text('ADAPTIVE LEARNING PLATFORM', 0, 72, { align: 'center', width: W, characterSpacing: 2 })
    .restore();

  // Decorative divider under platform name
  const lineY = 88;
  doc.save()
    .moveTo(180, lineY).lineTo(W - 180, lineY)
    .lineWidth(0.5)
    .strokeColor(C.gold)
    .stroke()
    .restore();

  // Tiny ornament dots
  [W / 2 - 80, W / 2, W / 2 + 80].forEach((x) => {
    doc.save()
      .circle(x, lineY, 2.5)
      .fillColor(C.gold)
      .fill()
      .restore();
  });
};

/** Draw the main certificate title */
const drawTitle = (doc) => {
  const W = doc.page.width;

  doc.save()
    .fontSize(28)
    .font('Helvetica-Bold')
    .fillColor(C.navy)
    .text('Certificate of Completion', 0, 105, { align: 'center', width: W })
    .restore();

  // Underline accent
  const lineW = 240;
  const cx = (W - lineW) / 2;
  doc.save()
    .moveTo(cx, 140).lineTo(cx + lineW, 140)
    .lineWidth(2)
    .strokeColor(C.blue2)
    .stroke()
    .restore();
};

/** Draw the recipient name area */
const drawRecipient = (doc, name) => {
  const W = doc.page.width;

  doc.save()
    .fontSize(11)
    .font('Helvetica')
    .fillColor(C.muted)
    .text('This is to certify that', 0, 160, { align: 'center', width: W })
    .restore();

  // Name on a tinted background band
  const bandY = 180;
  const bandH = 48;
  doc.save()
    .rect(80, bandY, W - 160, bandH)
    .fillColor(C.light)
    .fill()
    .restore();

  // Name text
  doc.save()
    .fontSize(26)
    .font('Helvetica-Bold')
    .fillColor(C.navy)
    .text(name, 80, bandY + 10, { align: 'center', width: W - 160 })
    .restore();

  // Bottom accent line under name band
  doc.save()
    .moveTo(80, bandY + bandH)
    .lineTo(W - 80, bandY + bandH)
    .lineWidth(1.5)
    .strokeColor(C.blue)
    .stroke()
    .restore();
};

/** Draw the achievement text + course name */
const drawCourseSection = (doc, courseName) => {
  const W = doc.page.width;

  doc.save()
    .fontSize(11)
    .font('Helvetica')
    .fillColor(C.muted)
    .text('has successfully completed the course', 0, 245, { align: 'center', width: W })
    .restore();

  doc.save()
    .fontSize(18)
    .font('Helvetica-Bold')
    .fillColor(C.blue)
    .text(courseName, 0, 265, { align: 'center', width: W })
    .restore();

  // Decorative dots row
  const dotY = 295;
  const dotCount = 7;
  const dotSpacing = 16;
  const startX = (W - dotCount * dotSpacing) / 2;
  for (let i = 0; i < dotCount; i++) {
    const radius = i === 3 ? 3 : 2;
    doc.save()
      .circle(startX + i * dotSpacing, dotY, radius)
      .fillColor(i === 3 ? C.gold : C.silver)
      .fill()
      .restore();
  }
};

/** Draw the metadata row (date, org, level) */
const drawMeta = (doc, issuedAt, organizationName) => {
  const W = doc.page.width;
  const colW = (W - 160) / 3;
  const metaY = 315;
  const metaItems = [
    { label: 'COMPLETION DATE', value: new Date(issuedAt).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' }) },
    { label: 'ISSUED BY', value: organizationName || 'ThinkInLogic' },
    { label: 'CREDENTIAL', value: 'Certificate of Completion' },
  ];

  metaItems.forEach((item, i) => {
    const x = 80 + i * colW;
    doc.save()
      .fontSize(7.5)
      .font('Helvetica-Bold')
      .fillColor(C.silver)
      .text(item.label, x, metaY, { width: colW, align: 'center', characterSpacing: 1 })
      .restore();

    doc.save()
      .fontSize(10)
      .font('Helvetica-Bold')
      .fillColor(C.navy)
      .text(item.value, x, metaY + 14, { width: colW, align: 'center' })
      .restore();

    // Vertical separator
    if (i < 2) {
      doc.save()
        .moveTo(80 + (i + 1) * colW, metaY - 2)
        .lineTo(80 + (i + 1) * colW, metaY + 30)
        .lineWidth(0.5)
        .strokeColor('#e2e8f0')
        .stroke()
        .restore();
    }
  });
};

/** Draw signature columns */
const drawSignatures = (doc, issuerName) => {
  const W = doc.page.width;
  const sigY = 370;
  const cols = [
    { label: issuerName || 'Course Instructor', title: 'Instructor' },
    { label: 'ThinkInLogic', title: 'Platform Director' },
  ];
  const colW = 140;
  const gap = (W - cols.length * colW) / (cols.length + 1);

  cols.forEach((col, i) => {
    const x = gap + i * (colW + gap);

    // Signature line
    doc.save()
      .moveTo(x, sigY + 30)
      .lineTo(x + colW, sigY + 30)
      .lineWidth(1)
      .strokeColor(C.navy)
      .stroke()
      .restore();

    doc.save()
      .fontSize(10)
      .font('Helvetica-Bold')
      .fillColor(C.navy)
      .text(col.label, x, sigY + 34, { width: colW, align: 'center' })
      .restore();

    doc.save()
      .fontSize(8)
      .font('Helvetica')
      .fillColor(C.muted)
      .text(col.title, x, sigY + 48, { width: colW, align: 'center' })
      .restore();
  });
};

/** Draw certificate ID + QR code at bottom */
const drawFooter = async (doc, certificateId, verifyUrl) => {
  const W = doc.page.width;
  const footerY = 430;

  // Thin top rule
  doc.save()
    .moveTo(80, footerY)
    .lineTo(W - 80, footerY)
    .lineWidth(0.5)
    .strokeColor('#e2e8f0')
    .stroke()
    .restore();

  // Certificate ID
  doc.save()
    .fontSize(8)
    .font('Helvetica')
    .fillColor(C.silver)
    .text('CERTIFICATE ID', 80, footerY + 8, { characterSpacing: 1 })
    .restore();

  doc.save()
    .fontSize(9)
    .font('Helvetica-Bold')
    .fillColor(C.muted)
    .text(certificateId, 80, footerY + 20)
    .restore();

  // Verification note
  doc.save()
    .fontSize(7.5)
    .font('Helvetica')
    .fillColor(C.silver)
    .text(`Verify at: ${verifyUrl}`, 80, footerY + 34, { width: 320 })
    .restore();

  // QR Code (right-aligned in footer)
  try {
    const qrBuffer = await QRCode.toBuffer(verifyUrl, {
      type: 'png',
      width: 64,
      margin: 1,
      color: { dark: C.navy, light: '#ffffff' },
    });
    doc.image(qrBuffer, W - 120, footerY + 4, { width: 56, height: 56 });

    doc.save()
      .fontSize(6.5)
      .font('Helvetica')
      .fillColor(C.silver)
      .text('Scan to verify', W - 120, footerY + 62, { width: 56, align: 'center' })
      .restore();
  } catch {
    // QR generation failed — skip silently
  }
};

// ── Public API ─────────────────────────────────────────────────────────────────

/**
 * Generate a unique certificateId (CERT-YYYYMM-XXXX)
 */
const generateCertificateId = () => {
  const now = new Date();
  const ym = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
  const hex = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `CERT-${ym}-${hex}`;
};

/**
 * Find or create a certificate for a student+course.
 * Returns the certificate record (will not create duplicates).
 */
exports.ensureCertificate = async ({ userId, courseId, issuedByUserId, issuedByName }) => {
  // De-dup check
  const existing = await Certificate.findOne({ userId, courseId: courseId.toUpperCase(), status: 'active' });
  if (existing) return existing;

  const [student, course, template] = await Promise.all([
    User.findOne({ userId }),
    Course.findOne({ courseId: courseId.toUpperCase() }),
    CertificateTemplate.findOne({ isActive: true }).sort({ createdAt: -1 }),
  ]);

  if (!student) throw new Error('Student not found');
  if (!course) throw new Error('Course not found');

  const cert = await Certificate.create({
    certificateId: generateCertificateId(),
    userId,
    courseId: courseId.toUpperCase(),
    title: `Certificate of Completion — ${course.courseName}`,
    templateId: template?.templateId || null,
    recipientName: student.name,
    issuedBy: issuedByUserId || 'system',
    issuerName: template?.issuerName || issuedByName || 'ThinkInLogic',
  });

  return cert;
};

/**
 * Stream a professional PDF for a given certificate record into `res`.
 * @param {object} cert  Certificate document
 * @param {object} res   Express response
 * @param {string} baseUrl  e.g. https://thinkinlogic.app/verify
 */
exports.streamCertificatePdf = async (cert, res, baseUrl) => {
  const [student, course, template] = await Promise.all([
    User.findOne({ userId: cert.userId }).select('name email'),
    Course.findOne({ courseId: cert.courseId }).select('courseName organizationId'),
    cert.templateId
      ? CertificateTemplate.findOne({ templateId: cert.templateId })
      : CertificateTemplate.findOne({ isActive: true }).sort({ createdAt: -1 }),
  ]);

  const recipientName = cert.recipientName || student?.name || cert.userId;
  const courseName    = course?.courseName || cert.courseId;
  const issuerName    = cert.issuerName || template?.issuerName || 'ThinkInLogic';
  const orgName       = template?.name || 'ThinkInLogic';
  const verifyUrl     = `${baseUrl}/${cert.certificateId}`;
  const fileName      = `certificate_${recipientName.replace(/\s+/g, '_')}.pdf`;

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
  res.setHeader('X-Certificate-Id', cert.certificateId);

  const doc = new PDFDocument({ size: 'A4', margin: 0, info: {
    Title: `Certificate of Completion — ${courseName}`,
    Author: 'ThinkInLogic',
    Subject: courseName,
    Keywords: 'certificate, completion, thinkinlogic',
  }});

  doc.pipe(res);

  // White background
  doc.save()
    .rect(0, 0, doc.page.width, doc.page.height)
    .fillColor(C.white)
    .fill()
    .restore();

  // Sections
  drawFrame(doc);
  drawHeader(doc);
  drawTitle(doc);
  drawRecipient(doc, recipientName);
  drawCourseSection(doc, courseName);
  drawMeta(doc, cert.issuedAt, orgName);
  drawSignatures(doc, issuerName);
  await drawFooter(doc, cert.certificateId, verifyUrl);

  // Revoked watermark
  if (cert.status === 'revoked') {
    doc.save()
      .fontSize(72)
      .font('Helvetica-Bold')
      .fillColor('rgba(220,38,38,0.12)')
      .rotate(-45, { origin: [doc.page.width / 2, doc.page.height / 2] })
      .text('REVOKED', 0, doc.page.height / 2 - 36, { align: 'center', width: doc.page.width })
      .restore();
  }

  doc.end();
};

exports.generateCertificateId = generateCertificateId;
