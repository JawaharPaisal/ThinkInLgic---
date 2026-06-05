const mongoose = require('mongoose');

const pathItemSchema = new mongoose.Schema({
  topicId: {
    type: String,
    required: true,
    uppercase: true
  },
  order: {
    type: Number,
    default: 0
  }
}, { _id: false });

const learningPathTemplateSchema = new mongoose.Schema({
  templateId: {
    type: String,
    required: true,
    unique: true,
    uppercase: true,
    index: true
  },
  courseId: {
    type: String,
    required: true,
    uppercase: true,
    index: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  path: [pathItemSchema],
  rules: {
    masteryScoreThreshold: {
      type: Number,
      default: 0.8,
      min: 0,
      max: 1
    },
    requireHardCompletion: {
      type: Boolean,
      default: true
    }
  },
  isActive: {
    type: Boolean,
    default: true,
    index: true
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

learningPathTemplateSchema.index({ templateId: 1 });
learningPathTemplateSchema.index({ courseId: 1, isActive: 1 });

module.exports = mongoose.model('LearningPathTemplate', learningPathTemplateSchema);
