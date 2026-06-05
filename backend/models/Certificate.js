const mongoose = require('mongoose');

const certificateSchema = new mongoose.Schema({
  certificateId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  userId: {
    type: String,
    required: true,
    index: true
  },
  courseId: {
    type: String,
    required: true,
    index: true
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  templateId: {
    type: String,
    index: true
  },
  recipientName: {
    type: String,
    trim: true
  },
  issuedBy: {
    type: String,
    required: true
  },
  issuerName: {
    type: String,
    trim: true
  },
  issuedAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  status: {
    type: String,
    enum: ['active', 'revoked'],
    default: 'active',
    index: true
  },
  notes: {
    type: String,
    trim: true
  }
});

certificateSchema.index({ userId: 1, courseId: 1 });
certificateSchema.index({ userId: 1, issuedAt: -1 });

module.exports = mongoose.model('Certificate', certificateSchema);
