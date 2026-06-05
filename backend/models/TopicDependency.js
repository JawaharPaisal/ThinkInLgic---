const mongoose = require('mongoose');

const topicDependencySchema = new mongoose.Schema({
  topicId: {
    type: String, // topicId reference
    required: true,
    index: true
  },
  dependsOn: [{
    type: String, // topicId references (prerequisites)
    index: true
  }],
  dependencyType: {
    type: String,
    enum: ['mandatory', 'recommended'],
    default: 'mandatory',
    index: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Indexes for optimized reads
topicDependencySchema.index({ topicId: 1 }, { unique: true });
topicDependencySchema.index({ dependsOn: 1 });
topicDependencySchema.index({ dependencyType: 1 });

module.exports = mongoose.model('TopicDependency', topicDependencySchema);
