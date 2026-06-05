const mongoose = require('mongoose');

const readReceiptSchema = new mongoose.Schema({
  userId: {
    type: String,
    required: true
  },
  readAt: {
    type: Date,
    default: Date.now
  }
}, { _id: false });

const notificationSchema = new mongoose.Schema({
  notificationId: {
    type: String,
    required: true,
    unique: true,
    uppercase: true,
    index: true
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  message: {
    type: String,
    required: true,
    trim: true
  },
  channels: {
    type: [String],
    enum: ['in_app', 'email', 'sms', 'whatsapp'],
    default: ['in_app']
  },
  targetRole: {
    type: String,
    enum: ['student', 'mentor', 'admin', 'all'],
    default: 'student',
    index: true
  },
  organizationId: {
    type: String,
    index: true
  },
  courseId: {
    type: String,
    index: true
  },
  groupId: {
    type: String,
    index: true
  },
  userId: {
    type: String,
    index: true
  },
  status: {
    type: String,
    enum: ['active', 'archived'],
    default: 'active',
    index: true
  },
  createdBy: {
    type: String,
    index: true
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  readBy: [readReceiptSchema]
});

notificationSchema.index({ targetRole: 1, createdAt: -1 });
notificationSchema.index({ organizationId: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
