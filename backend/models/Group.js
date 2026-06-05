const mongoose = require('mongoose');

const groupSchema = new mongoose.Schema({
  groupId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  groupName: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  assignedCourse: {
    type: String, // courseId reference
    required: true,
    index: true
  },
  students: [{
    type: String, // userId references
    index: true
  }],
  mentorId: {
    type: String, // userId reference (optional)
    index: true
  },
  createdBy: {
    type: String, // userId reference (admin)
    required: true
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

// Indexes for optimized reads
groupSchema.index({ groupId: 1 });
groupSchema.index({ assignedCourse: 1 });
groupSchema.index({ students: 1 });
groupSchema.index({ createdBy: 1 });

module.exports = mongoose.model('Group', groupSchema);
