const mongoose = require('mongoose');

const rlRecommendationSchema = new mongoose.Schema({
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
  stateVector: {
    type: Map,
    of: Number, // topicId -> performance score (0 to 1)
    required: true
  },
  recommendedTopic: {
    type: String, // topicId reference
    required: true,
    index: true
  },
  reason: {
    type: String,
    trim: true
  },
  modelVersion: {
    type: String,
    default: 'DQN_v1',
    index: true
  },
  qValue: {
    type: Number,
    default: 0
  },
  confidence: {
    type: Number,
    default: 0,
    min: 0,
    max: 1
  },
  isAccepted: {
    type: Boolean,
    default: false,
    index: true
  },
  acceptedAt: {
    type: Date,
    index: true
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  }
});

// Indexes for optimized reads
rlRecommendationSchema.index({ userId: 1, courseId: 1 });
rlRecommendationSchema.index({ userId: 1, createdAt: -1 });
rlRecommendationSchema.index({ recommendedTopic: 1 });
rlRecommendationSchema.index({ isAccepted: 1, createdAt: -1 });

module.exports = mongoose.model('RLRecommendation', rlRecommendationSchema);
