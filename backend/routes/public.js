const express = require('express');
const router = express.Router();
const publicController = require('../controllers/publicController');

router.get('/organizations', publicController.getOrganizations);
router.get('/certificates/:id/verify', publicController.verifyCertificate);
router.get('/certificates/:id/pdf', publicController.downloadCertificatePdf);

module.exports = router;
