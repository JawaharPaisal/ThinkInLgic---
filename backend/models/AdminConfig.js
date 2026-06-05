const mongoose = require('mongoose');

const adminConfigSchema = new mongoose.Schema({
  configType: {
    type: String,
    required: true,
    unique: true,
    enum: [
      'SCORING_RULES',
      'REWARD_CONFIG',
      'DIFFICULTY_THRESHOLDS',
      'PLACEMENT_CRITERIA',
      'PLACEMENT_MODEL',
      'RL_PARAMETERS',
      'SYSTEM_SETTINGS'
    ],
    index: true
  },
  scoreThresholds: {
    high: {
      type: Number,
      default: 0.9,
      min: 0,
      max: 1
    },
    medium: {
      type: Number,
      default: 0.7,
      min: 0,
      max: 1
    },
    low: {
      type: Number,
      default: 0.5,
      min: 0,
      max: 1
    }
  },
  rewardConfig: {
    completionBonus: {
      type: Number,
      default: 1.0
    },
    improvementMultiplier: {
      type: Number,
      default: 1.0
    },
    penaltyMultiplier: {
      type: Number,
      default: -0.5
    }
  },
  difficultyThresholds: {
    easy: {
      minScore: {
        type: Number,
        default: 0.0
      },
      maxScore: {
        type: Number,
        default: 0.6
      }
    },
    medium: {
      minScore: {
        type: Number,
        default: 0.6
      },
      maxScore: {
        type: Number,
        default: 0.8
      }
    },
    hard: {
      minScore: {
        type: Number,
        default: 0.8
      },
      maxScore: {
        type: Number,
        default: 1.0
      }
    }
  },
  placementCriteria: {
    minTopicsCompleted: {
      type: Number,
      default: 5
    },
    minOverallScore: {
      type: Number,
      default: 0.7
    },
    minCodingAccuracy: {
      type: Number,
      default: 0.6
    },
    minMCQAccuracy: {
      type: Number,
      default: 0.65
    }
  },
  rlParameters: {
    learningRate: {
      type: Number,
      default: 0.1
    },
    discountFactor: {
      type: Number,
      default: 0.95
    },
    epsilon: {
      type: Number,
      default: 0.1
    },
    epsilonDecay: {
      type: Number,
      default: 0.995
    }
  },
  value: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  description: {
    type: String,
    trim: true
  },
  updatedBy: {
    type: String, // userId reference (admin)
    index: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now,
    index: true
  }
});

// Indexes for optimized reads
adminConfigSchema.index({ configType: 1 }, { unique: true });
adminConfigSchema.index({ updatedAt: -1 });

module.exports = mongoose.model('AdminConfig', adminConfigSchema);
