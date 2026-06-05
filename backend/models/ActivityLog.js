const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema({
  userId: {
    type: String, // userId reference
    required: true,
    index: true
  },
  action: {
    type: String,
    required: true,
    enum: [
      'LOGIN',
      'LOGOUT',
      'ADMIN_CREATED',
      'ADMIN_UPDATED',
      'COURSE_CREATED',
      'COURSE_UPDATED',
      'TOPIC_CREATED',
      'TOPIC_UPDATED',
      'LESSON_CREATED',
      'LESSON_UPDATED',
      'ASSESSMENT_CREATED',
      'ASSESSMENT_UPDATED',
      'CODING_PROBLEM_CREATED',
      'CODING_PROBLEM_UPDATED',
      'ORGANIZATION_CREATED',
      'ORGANIZATION_UPDATED',
      'CERTIFICATE_ISSUED',
      'CERTIFICATE_UPDATED',
      'TEMPLATE_CREATED',
      'TEMPLATE_UPDATED',
      'LEARNING_PATH_TEMPLATE_CREATED',
      'LEARNING_PATH_TEMPLATE_UPDATED',
      'NOTIFICATION_CREATED',
      'NOTIFICATION_READ',
      'PLAYBOOK_EXECUTED',
      'STARTED_ASSESSMENT',
      'COMPLETED_ASSESSMENT',
      'SOLVED_PROBLEM',
      'ATTEMPTED_PROBLEM',
      'VIEWED_TOPIC',
      'COMPLETED_TOPIC',
      'VIEWED_RECOMMENDATION',
      'ACCEPTED_RECOMMENDATION',
      'VIEWED_PROGRESS',
      'VIEWED_ANALYTICS'
    ],
    index: true
  },
  metadata: {
    type: Map,
    of: mongoose.Schema.Types.Mixed,
    default: {}
  },
  resourceType: {
    type: String,
    enum: [
      'assessment',
      'coding_problem',
      'topic',
      'course',
      'recommendation',
      'notification',
      'organization',
      'certificate',
      'certificate_template',
      'lesson',
      'learning_path_template',
      'user',
      'system'
    ],
    default: 'system',
    index: true
  },
  resourceId: {
    type: String, // Can be assessmentId, problemId, topicId, etc.
    index: true
  },
  organizationId: {
    type: String,
    index: true
  },
  ipAddress: {
    type: String
  },
  userAgent: {
    type: String
  },
  timestamp: {
    type: Date,
    default: Date.now,
    index: true
  }
});

// Indexes for optimized reads
activityLogSchema.index({ userId: 1, timestamp: -1 });
activityLogSchema.index({ action: 1, timestamp: -1 });
activityLogSchema.index({ resourceType: 1, resourceId: 1 });
activityLogSchema.index({ timestamp: -1 });
activityLogSchema.index({ userId: 1, action: 1, timestamp: -1 });
activityLogSchema.index({ organizationId: 1, timestamp: -1 });

module.exports = mongoose.model('ActivityLog', activityLogSchema);
