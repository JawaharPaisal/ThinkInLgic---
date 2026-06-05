const mongoose = require('mongoose');

const proctorEventSchema = new mongoose.Schema({
  type: {
    type: String,
    required: true
  },
  detail: {
    type: String,
    trim: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, { _id: false });

const proctorFlagSchema = new mongoose.Schema({
  type: {
    type: String,
    required: true
  },
  count: {
    type: Number,
    default: 0
  },
  lastAt: {
    type: Date
  }
}, { _id: false });

const proctoringSessionSchema = new mongoose.Schema({
  sessionId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  userId: {
    type: String,
    required: true,
    index: true
  },
  assessmentId: {
    type: String,
    required: true,
    index: true
  },
  courseId: {
    type: String,
    required: true,
    index: true
  },
  topicId: {
    type: String,
    index: true
  },
  status: {
    type: String,
    enum: ['active', 'ended', 'flagged'],
    default: 'active',
    index: true
  },
  startedAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  endedAt: {
    type: Date,
    index: true
  },
  lastHeartbeatAt: {
    type: Date,
    index: true
  },
  durationSeconds: {
    type: Number,
    default: 0
  },
  userAgent: {
    type: String
  },
  ipAddress: {
    type: String
  },
  events: [proctorEventSchema],
  flags: [proctorFlagSchema]
});

proctoringSessionSchema.index({ userId: 1, assessmentId: 1 });
proctoringSessionSchema.index({ assessmentId: 1, status: 1 });
proctoringSessionSchema.index({ courseId: 1, status: 1 });
proctoringSessionSchema.index({ topicId: 1, status: 1 });

module.exports = mongoose.model('ProctoringSession', proctoringSessionSchema);
