const mongoose = require('mongoose');

const problemAttemptSchema = new mongoose.Schema({
  userId: {
    type: String, // userId reference
    required: true,
    index: true
  },
  problemId: {
    type: String, // problemId reference
    required: true,
    index: true
  },
  topicId: {
    type: String, // topicId reference
    required: true,
    index: true
  },
  courseId: {
    type: String, // courseId reference
    required: true,
    index: true
  },
  attempts: {
    type: Number,
    default: 0,
    index: true
  },
  status: {
    type: String,
    enum: ['passed', 'failed', 'pending'],
    default: 'pending',
    index: true
  },
  scoreContribution: {
    type: Number,
    default: 0,
    min: 0,
    max: 1
  },
  code: {
    type: String,
    required: true
  },
  language: {
    type: String,
    default: 'C',
    enum: ['C', 'C++', 'Java', 'Python', 'JavaScript']
  },
  testCasesPassed: {
    type: Number,
    default: 0
  },
  totalTestCases: {
    type: Number,
    required: true
  },
  score: {
    type: Number,
    default: 0
  },
  executionTime: {
    type: Number, // in milliseconds
    default: 0
  },
  firstAttemptAt: {
    type: Date,
    default: Date.now
  },
  lastAttemptAt: {
    type: Date,
    default: Date.now,
    index: true
  }
});

// Indexes for optimized reads
problemAttemptSchema.index({ userId: 1, problemId: 1 });
problemAttemptSchema.index({ userId: 1, topicId: 1 });
problemAttemptSchema.index({ userId: 1, courseId: 1 });
problemAttemptSchema.index({ status: 1, lastAttemptAt: -1 });
problemAttemptSchema.index({ userId: 1, status: 1 });

module.exports = mongoose.model('ProblemAttempt', problemAttemptSchema);
