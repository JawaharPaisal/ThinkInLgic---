const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  userId: {
    type: String,
    unique: true,
    sparse: true,
    index: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    index: true
  },
  passwordHash: {
    type: String,
    required: function () {
      return this.authProvider === 'local';
    }
  },
  authProvider: {
    type: String,
    enum: ['google', 'local', 'oidc'],
    default: 'local'
  },
  googleId: {
    type: String,
    sparse: true,
    unique: true,
    index: true
  },
  oidcIssuer: {
    type: String,
    index: true
  },
  oidcSubject: {
    type: String,
    index: true
  },
  role: {
    type: String,
    enum: ['student', 'admin', 'mentor'],
    default: 'student',
    index: true
  },
  college: {
    type: String,
    trim: true
  },
  department: {
    type: String,
    trim: true
  },
  phoneNumber: {
    type: String,
    trim: true
  },
  year: {
    type: Number
  },
  groups: [{
    type: String, // groupId references
    index: true
  }],
  enrolledCourses: [{
    type: String, // courseId references
    index: true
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
  lastLogin: {
    type: Date,
    index: true
  },
  status: {
    type: String,
    enum: ['active', 'blocked'],
    default: 'active',
    index: true
  },
  mustChangePassword: {
    type: Boolean,
    default: false,
    index: true
  }
});

// Generate userId before save if not present
userSchema.pre('save', async function (next) {
  if (!this.userId && this.isNew) {
    // Generate userId: U + timestamp + random
    this.userId = `U${Date.now()}${Math.floor(Math.random() * 1000)}`;
  }

  if (this.isModified('passwordHash') && this.passwordHash && !this.passwordHash.startsWith('$2a$')) {
    this.passwordHash = await bcrypt.hash(this.passwordHash, 10);
  }
  next();
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  if (!this.passwordHash) return false;
  return await bcrypt.compare(candidatePassword, this.passwordHash);
};

// Indexes for optimized reads
// userSchema.index({ email: 1 }); // Already defined in schema
// userSchema.index({ userId: 1 }); // Already defined in schema
userSchema.index({ role: 1, status: 1 });
// userSchema.index({ groups: 1 }); // Already defined in schema
// userSchema.index({ enrolledCourses: 1 }); // Already defined in schema

module.exports = mongoose.model('User', userSchema);
