const mongoose = require('mongoose');

const certificateTemplateSchema = new mongoose.Schema({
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
  issuerName: {
    type: String,
    required: true,
    trim: true
  },
  footerNote: {
    type: String,
    trim: true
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

certificateTemplateSchema.index({ templateId: 1 });
certificateTemplateSchema.index({ isActive: 1 });

module.exports = mongoose.model('CertificateTemplate', certificateTemplateSchema);
