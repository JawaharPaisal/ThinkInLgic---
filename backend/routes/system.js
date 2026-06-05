const express = require('express');
const router = express.Router();
const systemController = require('../controllers/systemController');
const { auth } = require('../middleware/auth');

// Topic Progress Updates
router.post('/update-topic-progress', auth, systemController.updateTopicProgress);

// RL Recommendations
router.post('/generate-recommendation', auth, systemController.generateRecommendation);
router.post('/log-reward', auth, systemController.logReward);

// Placement Analytics
router.post('/update-placement-analytics', auth, systemController.updatePlacementAnalytics);

module.exports = router;

