const mongoose = require('mongoose');

const playbookRunLogSchema = new mongoose.Schema({
  templateId: {
    type: String,
    required: true,
    index: true
  },
  templateName: {
    type: String,
    trim: true
  },
  organizationId: {
    type: String,
    index: true
  },
  courseId: {
    type: String,
    index: true
  },
  rules: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  channels: {
    type: [String],
    default: []
  },
  matchedCount: {
    type: Number,
    default: 0
  },
  notifiedCount: {
    type: Number,
    default: 0
  },
  sampleUserIds: {
    type: [String],
    default: []
  },
  runBy: {
    type: String,
    index: true
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  }
});

playbookRunLogSchema.index({ templateId: 1, createdAt: -1 });

module.exports = mongoose.model('PlaybookRunLog', playbookRunLogSchema);
