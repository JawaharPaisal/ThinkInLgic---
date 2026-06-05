const mongoose = require('mongoose');

const organizationSchema = new mongoose.Schema({
  organizationId: {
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
  logoUrl: {
    type: String,
    trim: true
  },
  primaryColor: {
    type: String,
    trim: true
  },
  secondaryColor: {
    type: String,
    trim: true
  },
  customDomain: {
    type: String,
    trim: true,
    lowercase: true
  },
  oidcEnabled: {
    type: Boolean,
    default: false,
    index: true
  },
  oidcIssuerUrl: {
    type: String,
    trim: true
  },
  oidcClientId: {
    type: String,
    trim: true
  },
  oidcClientSecret: {
    type: String,
    trim: true
  },
  oidcScopes: [{
    type: String,
    trim: true
  }],
  domains: [{
    type: String,
    lowercase: true,
    trim: true
  }],
  status: {
    type: String,
    enum: ['active', 'inactive'],
    default: 'active',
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

organizationSchema.index({ organizationId: 1 });
organizationSchema.index({ status: 1 });

module.exports = mongoose.model('Organization', organizationSchema);
