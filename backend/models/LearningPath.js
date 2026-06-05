const mongoose = require('mongoose');

const pathItemSchema = new mongoose.Schema({
  topicId: {
    type: String, // topicId reference
    required: true
  },
  status: {
    type: String,
    enum: ['completed', 'in_progress', 'pending', 'skipped'],
    default: 'pending'
  },
  order: {
    type: Number,
    default: 0
  },
  startedAt: {
    type: Date
  },
  completedAt: {
    type: Date
  }
}, { _id: false });

const learningPathSchema = new mongoose.Schema({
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
  path: [pathItemSchema],
  generatedBy: {
    type: String,
    enum: ['RL_AGENT', 'ADMIN', 'SYSTEM'],
    default: 'SYSTEM',
    index: true
  },
  currentTopicIndex: {
    type: Number,
    default: 0
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  lastUpdated: {
    type: Date,
    default: Date.now,
    index: true
  }
});

// Indexes for optimized reads
learningPathSchema.index({ userId: 1, courseId: 1 }, { unique: true });
learningPathSchema.index({ generatedBy: 1 });
learningPathSchema.index({ lastUpdated: -1 });

module.exports = mongoose.model('LearningPath', learningPathSchema);
