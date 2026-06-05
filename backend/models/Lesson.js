const mongoose = require('mongoose');

const lessonSchema = new mongoose.Schema({
  lessonId: {
    type: String,
    required: true,
    unique: true,
    uppercase: true,
    index: true
  },
  topicId: {
    type: String,
    required: true,
    index: true
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  contentType: {
    type: String,
    enum: ['markdown', 'text', 'video'],
    default: 'markdown',
    index: true
  },
  content: {
    type: String,
    required: true
  },
  order: {
    type: Number,
    default: 0,
    index: true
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

lessonSchema.index({ lessonId: 1 });
lessonSchema.index({ topicId: 1, order: 1 });
lessonSchema.index({ topicId: 1, isActive: 1 });

module.exports = mongoose.model('Lesson', lessonSchema);
