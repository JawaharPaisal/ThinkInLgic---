const mongoose = require('mongoose');

const notificationDeliveryLogSchema = new mongoose.Schema({
  notificationId: {
    type: String,
    required: true,
    index: true
  },
  userId: {
    type: String,
    index: true
  },
  channel: {
    type: String,
    enum: ['email', 'sms', 'whatsapp'],
    required: true,
    index: true
  },
  status: {
    type: String,
    enum: ['sent', 'failed', 'skipped'],
    default: 'sent',
    index: true
  },
  error: {
    type: String
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  }
});

notificationDeliveryLogSchema.index({ notificationId: 1, channel: 1, createdAt: -1 });

module.exports = mongoose.model('NotificationDeliveryLog', notificationDeliveryLogSchema);
