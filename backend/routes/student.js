const express = require('express');
const router = express.Router();
const studentController = require('../controllers/studentController');
const { auth } = require('../middleware/auth');

// Course & Topics
router.get('/course', auth, studentController.getAssignedCourse);
router.get('/topics', auth, studentController.getTopics);
router.get('/topics/:id', auth, studentController.getTopic);
router.get('/lessons/:topicId', auth, studentController.getLessons);

// Assessments
router.get('/assessments/:topicId', auth, studentController.getAssessment);
router.post('/assessments/:assessmentId/submit', auth, studentController.submitAssessment);

// Coding Problems
router.get('/coding-problems/:topicId', auth, studentController.getCodingProblems);
router.get('/coding-problems/problem/:id', auth, studentController.getCodingProblem);
router.post('/coding-problems/:problemId/submit', auth, studentController.submitCodingProblem);
router.post('/coding-problems/:problemId/compile', auth, studentController.compileCodingProblem);
router.post('/coding-problems/:problemId/evaluate', auth, studentController.evaluateCodingProblem);

// Progress
router.get('/progress', auth, studentController.getProgress);
router.get('/progress/:topicId', auth, studentController.getTopicProgress);
router.get('/learning-path', auth, studentController.getLearningPath);
router.get('/adaptive-path', auth, studentController.getAdaptivePath);

// Recommendations
router.get('/recommendations', auth, studentController.getRecommendation);
router.post('/recommendations/accept', auth, studentController.acceptRecommendation);

// Placement Analytics
router.get('/placement-analytics', auth, studentController.getPlacementAnalytics);

// Certificates
router.get('/certificates', auth, studentController.getCertificates);
router.post('/certificates/generate', auth, studentController.generateCertificate);
router.get('/certificates/:id/download', auth, studentController.downloadCertificate);

// Notifications
router.get('/notifications', auth, studentController.getNotifications);
router.post('/notifications/:id/read', auth, studentController.markNotificationRead);

module.exports = router;

