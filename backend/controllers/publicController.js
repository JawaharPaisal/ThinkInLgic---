const Organization = require('../models/Organization');
const Certificate = require('../models/Certificate');
const User = require('../models/User');
const Course = require('../models/Course');
const certificateService = require('../services/certificateService');

const getBaseVerifyUrl = (req) => {
  const frontendBase = process.env.FRONTEND_URL || 'http://localhost:3000';
  return `${frontendBase}/verify`;
};

// GET /api/public/organizations
exports.getOrganizations = async (req, res) => {
  try {
    const organizations = await Organization.find({ status: 'active' })
      .select('organizationId name description domains status logoUrl primaryColor secondaryColor customDomain oidcEnabled')
      .sort({ createdAt: -1 });
    res.json({ organizations });
  } catch {
    res.status(500).json({ message: 'Internal server error' });
  }
};

// GET /api/public/certificates/:id/verify
exports.verifyCertificate = async (req, res) => {
  try {
    const cert = await Certificate.findOne({ certificateId: req.params.id });
    if (!cert) return res.status(404).json({ message: 'Certificate not found' });

    const [student, course] = await Promise.all([
      User.findOne({ userId: cert.userId }).select('name email'),
      Course.findOne({ courseId: cert.courseId }).select('courseName'),
    ]);

    res.json({
      verified: cert.status === 'active',
      certificate: {
        certificateId: cert.certificateId,
        title: cert.title,
        status: cert.status,
        issuedAt: cert.issuedAt,
        issuedBy: cert.issuerName || cert.issuedBy,
        recipientName: cert.recipientName || student?.name,
        recipientEmail: student?.email,
        courseId: cert.courseId,
        courseName: course?.courseName,
        notes: cert.notes,
      },
    });
  } catch {
    res.status(500).json({ message: 'Internal server error' });
  }
};

// GET /api/public/certificates/:id/pdf  (no auth — public download)
exports.downloadCertificatePdf = async (req, res) => {
  try {
    const cert = await Certificate.findOne({ certificateId: req.params.id });
    if (!cert) return res.status(404).json({ message: 'Certificate not found' });

    await certificateService.streamCertificatePdf(cert, res, getBaseVerifyUrl(req));
  } catch (err) {
    if (!res.headersSent) {
      res.status(500).json({ message: err.message });
    }
  }
};
