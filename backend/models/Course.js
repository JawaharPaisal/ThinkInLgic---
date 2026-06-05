const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema({
  courseId: {
    type: String,
    required: true,
    unique: true,
    uppercase: true,
    index: true
  },
  courseName: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  topics: [{
    type: String, // topicId references
    index: true
  }],
  difficultyLevels: [{
    type: String,
    enum: ['easy', 'medium', 'hard'],
    default: ['easy', 'medium', 'hard']
  }],
  organizationId: {
    type: String,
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
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'archived'],
    default: 'active',
    index: true
  }
});

// Indexes for optimized reads
courseSchema.index({ courseId: 1 });
courseSchema.index({ status: 1 });
courseSchema.index({ topics: 1 });

module.exports = mongoose.model('Course', courseSchema);
