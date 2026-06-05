const mongoose = require('mongoose');

const assessmentAttemptSchema = new mongoose.Schema({
  assessmentId: {
    type: String, // assessmentId reference
    required: true,
    index: true
  },
  userId: {
    type: String, // userId reference
    required: true,
    index: true
  },
  courseId: {
    type: String, // courseId reference
    required: true,
    index: true
  },
  topicWiseScore: {
    type: Map,
    of: Number, // topicId -> score (0 to 1)
    default: {}
  },
  overallScore: {
    type: Number,
    default: 0,
    min: 0,
    max: 1,
    index: true
  },
  answers: [{
    questionId: String,
    questionIndex: Number,
    selectedAnswer: Number,
    isCorrect: Boolean,
    points: Number,
    topicId: String
  }],
  penaltyPoints: {
    type: Number,
    default: 0
  },
  score: {
    type: Number,
    default: 0
  },
  totalPoints: {
    type: Number,
    required: true
  },
  percentage: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  startedAt: {
    type: Date,
    default: Date.now
  },
  completedAt: {
    type: Date,
    index: true
  },
  timeSpent: {
    type: Number, // in seconds
    default: 0
  },
  attemptNumber: {
    type: Number,
    default: 1
  }
});

// Indexes for optimized reads
assessmentAttemptSchema.index({ userId: 1, assessmentId: 1 });
assessmentAttemptSchema.index({ userId: 1, courseId: 1 });
assessmentAttemptSchema.index({ completedAt: -1 });
assessmentAttemptSchema.index({ userId: 1, completedAt: -1 });

module.exports = mongoose.model('AssessmentAttempt', assessmentAttemptSchema);
