const mongoose = require('mongoose');

const playbookRuleSchema = new mongoose.Schema({
  minPlacementScore: Number,
  maxPlacementScore: Number,
  minTopicsCompleted: Number,
  minMcqAccuracy: Number,
  minCodingAccuracy: Number
}, { _id: false });

const playbookTemplateSchema = new mongoose.Schema({
  templateId: {
    type: String,
    required: true,
    unique: true,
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
  rules: {
    type: playbookRuleSchema,
    default: {}
  },
  notification: {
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

playbookTemplateSchema.index({ templateId: 1 });
playbookTemplateSchema.index({ isActive: 1 });

module.exports = mongoose.model('PlaybookTemplate', playbookTemplateSchema);
