const mongoose = require('mongoose');

const levelsSchema = new mongoose.Schema({
  easy: {
    problemCount: {
      type: Number,
      default: 0
    }
  },
  medium: {
    problemCount: {
      type: Number,
      default: 0
    }
  },
  hard: {
    problemCount: {
      type: Number,
      default: 0
    }
  }
}, { _id: false });

const topicSchema = new mongoose.Schema({
  topicId: {
    type: String,
    required: true,
    unique: true,
    uppercase: true,
    index: true
  },
  topicName: {
    type: String,
    required: true,
    trim: true
  },
  courseId: {
    type: String, // courseId reference
    required: true,
    index: true
  },
  description: {
    type: String,
    trim: true
  },
  levels: {
    type: levelsSchema,
    default: () => ({
      easy: { problemCount: 0 },
      medium: { problemCount: 0 },
      hard: { problemCount: 0 }
    })
  },
  mandatory: {
    type: Boolean,
    default: true,
    index: true
  },
  order: {
    type: Number,
    default: 0,
    index: true
  },
  assessmentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Assessment',
    default: null
  },
  codingProblemIds: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'CodingProblem'
  }],
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  updatedAt: {
    type: Date,
    default: Date.now
  },
  isActive: {
    type: Boolean,
    default: true,
    index: true
  }
});

// Indexes for optimized reads
topicSchema.index({ topicId: 1 });
topicSchema.index({ courseId: 1 });
topicSchema.index({ courseId: 1, order: 1 });
topicSchema.index({ mandatory: 1, isActive: 1 });

module.exports = mongoose.model('Topic', topicSchema);
