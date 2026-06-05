const mongoose = require('mongoose');

const levelsCompletedSchema = new mongoose.Schema({
  easy: {
    type: Boolean,
    default: false
  },
  medium: {
    type: Boolean,
    default: false
  },
  hard: {
    type: Boolean,
    default: false
  }
}, { _id: false });

const topicProgressSchema = new mongoose.Schema({
  userId: {
    type: String, // userId reference
    required: true,
    index: true
  },
  topicId: {
    type: String, // topicId reference
    required: true,
    index: true
  },
  courseId: {
    type: String, // courseId reference
    required: true,
    index: true
  },
  currentScore: {
    type: Number,
    default: 0,
    min: 0,
    max: 1,
    index: true
  },
  completed: {
    type: Boolean,
    default: false,
    index: true
  },
  levelsCompleted: {
    type: levelsCompletedSchema,
    default: () => ({
      easy: false,
      medium: false,
      hard: false
    })
  },
  // MCQ score from assessment
  mcqScore: {
    type: Number,
    default: 0,
    min: 0,
    max: 1
  },
  // Coding problem counts
  easyProblemsSolved: {
    type: Number,
    default: 0
  },
  mediumProblemsSolved: {
    type: Number,
    default: 0
  },
  hardProblemsSolved: {
    type: Number,
    default: 0
  },
  hardProblemsTotal: {
    type: Number,
    default: 0
  },
  totalEasyProblems: {
    type: Number,
    default: 0
  },
  totalMediumProblems: {
    type: Number,
    default: 0
  },
  totalHardProblems: {
    type: Number,
    default: 0
  },
  lastUpdated: {
    type: Date,
    default: Date.now,
    index: true
  },
  completedAt: {
    type: Date,
    index: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Update completed status when all hard problems are solved
topicProgressSchema.pre('save', function(next) {
  // IMPORTANT: Topic is completed ONLY when ALL hard problems are solved
  if (this.hardProblemsSolved >= this.hardProblemsTotal && this.hardProblemsTotal > 0) {
    this.completed = true;
    this.levelsCompleted.hard = true;
    if (!this.completedAt) {
      this.completedAt = new Date();
    }
  } else {
    // If hard problems not all solved, topic is not completed
    this.completed = false;
  }
  
  // Update level completion flags
  if (this.easyProblemsSolved >= this.totalEasyProblems && this.totalEasyProblems > 0) {
    this.levelsCompleted.easy = true;
  } else {
    this.levelsCompleted.easy = false;
  }
  
  if (this.mediumProblemsSolved >= this.totalMediumProblems && this.totalMediumProblems > 0) {
    this.levelsCompleted.medium = true;
  } else {
    this.levelsCompleted.medium = false;
  }
  
  if (this.hardProblemsSolved >= this.hardProblemsTotal && this.hardProblemsTotal > 0) {
    this.levelsCompleted.hard = true;
  } else {
    this.levelsCompleted.hard = false;
  }
  
  this.lastUpdated = new Date();
  next();
});

// Indexes for optimized reads
topicProgressSchema.index({ userId: 1, topicId: 1 }, { unique: true });
topicProgressSchema.index({ userId: 1, courseId: 1 });
topicProgressSchema.index({ userId: 1, completed: 1 });
topicProgressSchema.index({ completed: 1, lastUpdated: -1 });
topicProgressSchema.index({ currentScore: -1 });

module.exports = mongoose.model('TopicProgress', topicProgressSchema);
