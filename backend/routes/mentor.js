const express = require('express');
const router = express.Router();
const mentorController = require('../controllers/mentorController');
const { mentorAuth } = require('../middleware/auth');

router.get('/overview', mentorAuth, mentorController.getOverview);
router.get('/groups', mentorAuth, mentorController.getGroups);
router.get('/groups/:id', mentorAuth, mentorController.getGroupDetail);
router.get('/students/:id/progress', mentorAuth, mentorController.getStudentProgress);
router.get('/notifications', mentorAuth, mentorController.getNotifications);
router.post('/notifications/:id/read', mentorAuth, mentorController.markNotificationRead);

module.exports = router;
