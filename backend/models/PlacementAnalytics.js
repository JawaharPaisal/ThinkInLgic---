const mongoose = require('mongoose');

const placementAnalyticsSchema = new mongoose.Schema({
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
  codingAccuracy: {
    type: Number,
    default: 0,
    min: 0,
    max: 1
  },
  mcqAccuracy: {
    type: Number,
    default: 0,
    min: 0,
    max: 1
  },
  averageTimePerProblem: {
    type: Number, // in seconds
    default: 0
  },
  placementReadinessScore: {
    type: Number,
    default: 0,
    min: 0,
    max: 1,
    index: true
  },
  predictionScore: {
    type: Number,
    default: 0,
    min: 0,
    max: 1,
    index: true
  },
  predictionLabel: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'low',
    index: true
  },
  weakAreas: [{
    type: String, // topicId references
    index: true
  }],
  strongAreas: [{
    type: String, // topicId references
    index: true
  }],
  topicWiseScores: {
    type: Map,
    of: Number, // topicId -> score (0 to 1)
    default: {}
  },
  topicsCompleted: {
    type: Number,
    default: 0
  },
  /** Topics where the learner has taken the MCQ or solved at least one coding problem (for student-facing progress). */
  topicsEngaged: {
    type: Number,
    default: 0
  },
  totalTopics: {
    type: Number,
    default: 0
  },
  codingProblemsSolved: {
    type: Number,
    default: 0
  },
  totalCodingProblems: {
    type: Number,
    default: 0
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now,
    index: true
  }
});

// Indexes for optimized reads
placementAnalyticsSchema.index({ userId: 1, courseId: 1 }, { unique: true });
placementAnalyticsSchema.index({ placementReadinessScore: -1 });
placementAnalyticsSchema.index({ predictionLabel: 1, predictionScore: -1 });
placementAnalyticsSchema.index({ updatedAt: -1 });
placementAnalyticsSchema.index({ weakAreas: 1 });
placementAnalyticsSchema.index({ strongAreas: 1 });

module.exports = mongoose.model('PlacementAnalytics', placementAnalyticsSchema);
