const mongoose = require('mongoose');

const testCaseSchema = new mongoose.Schema({
  input: {
    type: String,
    required: true
  },
  output: {
    type: String,
    required: true
  },
  isHidden: {
    type: Boolean,
    default: false
  },
  points: {
    type: Number,
    default: 1
  }
}, { _id: false });

const codingProblemSchema = new mongoose.Schema({
  problemId: {
    type: String,
    required: true,
    unique: true,
    uppercase: true,
    index: true
  },
  courseId: {
    type: String, // courseId reference
    required: true,
    index: true
  },
  topicId: {
    type: String, // topicId reference
    required: true,
    index: true
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard'],
    required: true,
    index: true
  },
  language: {
    type: String,
    default: 'C',
    enum: ['C', 'C++', 'Java', 'Python', 'JavaScript']
  },
  testCases: [testCaseSchema],
  starterCode: {
    type: String,
    default: ''
  },
  solution: {
    type: String,
    default: ''
  },
  points: {
    type: Number,
    default: 10
  },
  timeLimit: {
    type: Number, // in seconds
    default: 5
  },
  memoryLimit: {
    type: Number, // in MB
    default: 256
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  updatedAt: {
    type: Date,
    default: Date.now
  },
  isActive: {
    type: Boolean,
    default: true,
    index: true
  }
});

// Indexes for optimized reads
codingProblemSchema.index({ problemId: 1 });
codingProblemSchema.index({ topicId: 1, difficulty: 1 });
codingProblemSchema.index({ courseId: 1, topicId: 1 });
codingProblemSchema.index({ isActive: 1 });

module.exports = mongoose.model('CodingProblem', codingProblemSchema);
