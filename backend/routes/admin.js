const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const proctoringController = require('../controllers/proctoringController');
const { adminAuth } = require('../middleware/auth');

// Course Management
router.post('/courses', adminAuth, adminController.createCourse);
router.get('/courses', adminAuth, adminController.getCourses);
router.get('/courses/:id', adminAuth, adminController.getCourse);
router.put('/courses/:id', adminAuth, adminController.updateCourse);

// Topic Management
router.post('/topics', adminAuth, adminController.createTopic);
router.get('/topics', adminAuth, adminController.getTopics);
router.get('/topics/:id', adminAuth, adminController.getTopic);
router.put('/topics/:id', adminAuth, adminController.updateTopic);

// Lesson Management
router.post('/lessons', adminAuth, adminController.createLesson);
router.get('/lessons', adminAuth, adminController.getLessons);
router.put('/lessons/:id', adminAuth, adminController.updateLesson);

// Learning Path Templates
router.post('/learning-path-templates', adminAuth, adminController.createLearningPathTemplate);
router.get('/learning-path-templates', adminAuth, adminController.getLearningPathTemplates);
router.put('/learning-path-templates/:id', adminAuth, adminController.updateLearningPathTemplate);

// Topic Dependencies
router.post('/topic-dependencies', adminAuth, adminController.createTopicDependency);
router.get('/topic-dependencies', adminAuth, adminController.getTopicDependencies);
router.put('/topic-dependencies/:topicId', adminAuth, adminController.updateTopicDependency);

// Assessment Management
router.post('/assessments', adminAuth, adminController.createAssessment);
router.get('/assessments', adminAuth, adminController.getAssessments);
router.get('/assessments/:id', adminAuth, adminController.getAssessment);
router.put('/assessments/:id', adminAuth, adminController.updateAssessment);

// Coding Problem Management
router.post('/coding-problems', adminAuth, adminController.createCodingProblem);
router.get('/coding-problems', adminAuth, adminController.getCodingProblems);
router.get('/coding-problems/:id', adminAuth, adminController.getCodingProblem);
router.put('/coding-problems/:id', adminAuth, adminController.updateCodingProblem);

// Group Management
router.post('/groups', adminAuth, adminController.createGroup);
router.get('/groups', adminAuth, adminController.getGroups);
router.get('/groups/:id', adminAuth, adminController.getGroup);
router.put('/groups/:id', adminAuth, adminController.updateGroup);
router.post('/groups/:id/assign-students', adminAuth, adminController.assignStudents);

// Student Management
router.get('/students', adminAuth, adminController.getStudents);
router.get('/students/:id', adminAuth, adminController.getStudent);
router.put('/students/:id/assign-course', adminAuth, adminController.assignCourseToStudent);

// Mentor Management
router.get('/mentors', adminAuth, adminController.getMentors);
router.post('/mentors', adminAuth, adminController.createMentor);
router.put('/mentors/:id', adminAuth, adminController.updateMentor);

// Organization Management
router.post('/organizations', adminAuth, adminController.createOrganization);
router.get('/organizations', adminAuth, adminController.getOrganizations);
router.put('/organizations/:id', adminAuth, adminController.updateOrganization);

// Proctoring
router.get('/proctoring/sessions', adminAuth, proctoringController.getSessions);
router.get('/proctoring/sessions/:id', adminAuth, proctoringController.getSessionDetail);

// Analytics
router.get('/analytics/overview', adminAuth, adminController.getOverview);
router.get('/analytics/students', adminAuth, adminController.getStudentAnalytics);
router.get('/analytics/assessments', adminAuth, adminController.getAssessmentAnalytics);
router.get('/analytics/coding', adminAuth, adminController.getCodingAnalytics);
router.get('/analytics/cohorts', adminAuth, adminController.getCohortAnalytics);
router.get('/analytics/skill-gaps', adminAuth, adminController.getSkillGapAnalytics);
router.get('/analytics/placement-predictions', adminAuth, adminController.getPlacementPredictions);
router.get('/analytics/adaptive', adminAuth, adminController.getAdaptiveAnalytics);
router.get('/analytics/adaptive/:userId', adminAuth, adminController.getAdaptiveStudentDetail);

// Audit Logs + Retention
router.get('/audit-logs', adminAuth, adminController.getAuditLogs);
router.get('/audit-logs/export', adminAuth, adminController.exportAuditLogsCsv);
router.post('/audit-logs/purge', adminAuth, adminController.purgeAuditLogs);
router.get('/system-settings', adminAuth, adminController.getSystemSettings);
router.put('/system-settings', adminAuth, adminController.updateSystemSettings);
router.get('/placement-model', adminAuth, adminController.getPlacementModelConfig);
router.put('/placement-model', adminAuth, adminController.updatePlacementModelConfig);

// Certificate Management
router.post('/certificate-templates', adminAuth, adminController.createCertificateTemplate);
router.get('/certificate-templates', adminAuth, adminController.getCertificateTemplates);
router.put('/certificate-templates/:id', adminAuth, adminController.updateCertificateTemplate);
router.post('/certificates', adminAuth, adminController.createCertificate);
router.get('/certificates', adminAuth, adminController.getCertificates);
router.put('/certificates/:id', adminAuth, adminController.updateCertificate);

// Notifications
router.post('/notifications', adminAuth, adminController.createNotification);
router.get('/notifications', adminAuth, adminController.getNotifications);
router.get('/notifications/delivery-logs', adminAuth, adminController.getNotificationDeliveryLogs);

// Playbooks
router.post('/playbooks', adminAuth, adminController.createPlaybookTemplate);
router.get('/playbooks', adminAuth, adminController.getPlaybookTemplates);
router.put('/playbooks/:id', adminAuth, adminController.updatePlaybookTemplate);
router.post('/playbooks/:templateId/preview', adminAuth, adminController.previewPlaybookTemplate);
router.post('/playbooks/:templateId/run', adminAuth, adminController.runPlaybookTemplate);
router.get('/playbooks/runs', adminAuth, adminController.getPlaybookRunLogs);

module.exports = router;

