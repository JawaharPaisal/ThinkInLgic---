const express = require('express');
const router = express.Router();
const proctoringController = require('../controllers/proctoringController');
const { auth } = require('../middleware/auth');

router.post('/start', auth, proctoringController.startSession);
router.post('/heartbeat', auth, proctoringController.heartbeat);
router.post('/event', auth, proctoringController.logEvent);
router.post('/end', auth, proctoringController.endSession);

module.exports = router;
