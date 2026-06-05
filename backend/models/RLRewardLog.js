const mongoose = require('mongoose');

const rlRewardLogSchema = new mongoose.Schema({
  userId: {
    type: String, // userId reference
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
  oldScore: {
    type: Number,
    required: true,
    min: 0,
    max: 1
  },
  newScore: {
    type: Number,
    required: true,
    min: 0,
    max: 1
  },
  reward: {
    type: Number,
    required: true
  },
  actionTaken: {
    type: String, // topicId reference
    required: true,
    index: true
  },
  rewardType: {
    type: String,
    enum: ['score_improvement', 'completion_bonus', 'penalty'],
    default: 'score_improvement',
    index: true
  },
  context: {
    type: Map,
    of: mongoose.Schema.Types.Mixed,
    default: {}
  },
  timestamp: {
    type: Date,
    default: Date.now,
    index: true
  }
});

// Indexes for optimized reads
rlRewardLogSchema.index({ userId: 1, topicId: 1 });
rlRewardLogSchema.index({ userId: 1, timestamp: -1 });
rlRewardLogSchema.index({ actionTaken: 1 });
rlRewardLogSchema.index({ rewardType: 1, timestamp: -1 });

module.exports = mongoose.model('RLRewardLog', rlRewardLogSchema);
