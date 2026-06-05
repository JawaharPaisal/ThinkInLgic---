const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  questionId: {
    type: String,
    required: true,
    index: true
  },
  questionText: {
    type: String,
    required: true
  },
  options: [{
    type: String,
    required: true
  }],
  partialCredits: {
    type: Map,
    of: Number, // optionIndex -> 0..1
    default: {}
  },
  correctAnswer: {
    type: Number,
    required: true,
    min: 0
  },
  topicId: {
    type: String, // topicId reference
    required: true,
    index: true
  },
  points: {
    type: Number,
    default: 1
  }
}, { _id: false });

const questionPoolSchema = new mongoose.Schema({
  poolId: {
    type: String,
    required: true
  },
  name: {
    type: String,
    trim: true
  },
  topicId: {
    type: String,
    index: true
  },
  questions: [questionSchema]
}, { _id: false });

const assessmentSchema = new mongoose.Schema({
  assessmentId: {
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
  type: {
    type: String,
    enum: ['MCQ', 'CODING', 'MIXED'],
    default: 'MCQ',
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
  topicsCovered: [{
    type: String, // topicId references
    index: true
  }],
  questions: [questionSchema],
  questionsPerTopic: {
    type: Number,
    default: 5
  },
  randomizeQuestions: {
    type: Boolean,
    default: false
  },
  shuffleOptions: {
    type: Boolean,
    default: false
  },
  useQuestionPool: {
    type: Boolean,
    default: false
  },
  poolSize: {
    type: Number,
    default: 0,
    min: 0
  },
  questionPools: [questionPoolSchema],
  maxAttempts: {
    type: Number,
    default: 1,
    min: 1
  },
  cooldownMinutes: {
    type: Number,
    default: 0,
    min: 0
  },
  attemptPenaltyPercent: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  negativeMarking: {
    type: Number,
    default: 0,
    min: 0,
    max: 1
  },
  totalQuestions: {
    type: Number,
    default: 0
  },
  totalPoints: {
    type: Number,
    default: 0
  },
  durationMinutes: {
    type: Number,
    default: 60
  },
  isInitialAssessment: {
    type: Boolean,
    default: false,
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
  },
  isActive: {
    type: Boolean,
    default: true,
    index: true
  }
});

// Calculate totals before save
assessmentSchema.pre('save', function(next) {
  if (this.questions && this.questions.length > 0) {
    this.questions.forEach((question, index) => {
      if (!question.questionId) {
        question.questionId = `Q${this.assessmentId || 'ASSESS'}-${index + 1}`;
      }
    });
  }
  if (this.questionPools && this.questionPools.length > 0) {
    this.questionPools.forEach((pool) => {
      pool.questions?.forEach((question, index) => {
        if (!question.questionId) {
          question.questionId = `Q${pool.poolId || this.assessmentId || 'POOL'}-${index + 1}`;
        }
      });
    });
  }
  if (this.questions && this.questions.length > 0) {
    this.totalQuestions = this.questions.length;
    this.totalPoints = this.questions.reduce((sum, q) => sum + q.points, 0);
  }
  if (this.topicsCovered && this.topicsCovered.length > 0 && !this.questionsPerTopic) {
    this.questionsPerTopic = Math.floor(this.totalQuestions / this.topicsCovered.length);
  }
  next();
});

// Indexes for optimized reads
assessmentSchema.index({ assessmentId: 1 });
assessmentSchema.index({ courseId: 1 });
assessmentSchema.index({ topicsCovered: 1 });
assessmentSchema.index({ isInitialAssessment: 1, isActive: 1 });

module.exports = mongoose.model('Assessment', assessmentSchema);
