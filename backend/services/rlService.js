const axios = require('axios');
const TopicProgress = require('../models/TopicProgress');
const TopicDependency = require('../models/TopicDependency');
const Topic = require('../models/Topic');
const Course = require('../models/Course');
const RLRewardLog = require('../models/RLRewardLog');

const RL_ENGINE_URL = process.env.RL_ENGINE_URL || 'http://localhost:8000';

/**
 * Get valid topics for recommendation (considering dependencies and completion)
 * @param {String} userId - User ID
 * @param {String} courseId - Course ID
 * @returns {Object} Valid topics and completed topics
 */
async function getValidTopics(userId, courseId) {
  try {
    const course = await Course.findOne({ courseId: courseId.toUpperCase() });
    if (!course) {
      throw new Error('Course not found');
    }
    
    const allTopics = await Topic.find({
      topicId: { $in: course.topics },
      isActive: true
    });
    
    // Get completed topics
    const progress = await TopicProgress.find({ userId, courseId: courseId.toUpperCase() });
    const completedTopics = new Set(
      progress.filter(p => p.completed).map(p => p.topicId)
    );
    
    // Get all dependencies
    const dependencies = await TopicDependency.find({
      topicId: { $in: allTopics.map(t => t.topicId) }
    });
    
    const dependencyMap = new Map();
    dependencies.forEach(dep => {
      dependencyMap.set(dep.topicId, dep.dependsOn || []);
    });
    
    // Filter valid topics (dependencies met and not completed)
    const validTopics = allTopics.filter(topic => {
      const topicId = topic.topicId;
      
      // Skip if already completed
      if (completedTopics.has(topicId)) {
        return false;
      }
      
      // Check prerequisites
      const prerequisites = dependencyMap.get(topicId) || [];
      const allPrerequisitesMet = prerequisites.every(prereqId => completedTopics.has(prereqId));
      
      return allPrerequisitesMet;
    });
    
    return {
      validTopicIds: validTopics.map(t => t.topicId),
      completedTopics: Array.from(completedTopics)
    };
  } catch (error) {
    throw error;
  }
}

/**
 * Get state vector from user's topic progress
 * @param {String} userId - User ID
 * @param {String} courseId - Course ID
 * @returns {Object} State vector (topicId -> score)
 */
async function getStateVector(userId, courseId) {
  try {
    const progress = await TopicProgress.find({
      userId,
      courseId: courseId.toUpperCase()
    });
    
    const stateVector = {};
    progress.forEach(p => {
      stateVector[p.topicId] = p.currentScore;
    });
    
    return stateVector;
  } catch (error) {
    throw error;
  }
}

/**
 * Get recommendation from RL engine
 * @param {String} userId - User ID
 * @param {String} courseId - Course ID
 * @returns {Object} Recommendation result
 */
exports.getRecommendation = async (userId, courseId) => {
  try {
    // Get valid topics and completed topics
    const { validTopicIds, completedTopics } = await getValidTopics(userId, courseId);
    
    if (validTopicIds.length === 0) {
      return {
        recommendedTopicId: null,
        confidence: 0.0,
        reason: 'No valid topics available (all completed or dependencies not met)'
      };
    }
    
    // Get state vector
    const stateVector = await getStateVector(userId, courseId);
    
    // Call RL engine
    try {
      const response = await axios.post(`${RL_ENGINE_URL}/recommend`, {
        userId,
        courseId: courseId.toUpperCase(),
        stateVector,
        validTopicIds,
        completedTopics
      });
      
      return {
        recommendedTopicId: response.data.recommendedTopicId,
        confidence: response.data.confidence,
        qValue: response.data.qValue,
        reason: response.data.reason,
        stateVector: response.data.stateVector
      };
    } catch (error) {
      // Fallback: return first valid topic
      console.error('RL engine error:', error.message);
      if (validTopicIds.length > 0) {
        return {
          recommendedTopicId: validTopicIds[0],
          confidence: 0.5,
          reason: 'Fallback recommendation (RL engine unavailable)'
        };
      }
      throw new Error('No valid topics for recommendation');
    }
  } catch (error) {
    throw error;
  }
};

/**
 * Update RL engine with reward
 * @param {String} userId - User ID
 * @param {String} topicId - Topic ID
 * @param {String} courseId - Course ID
 * @param {Number} previousScore - Previous topic score
 * @param {Number} newScore - New topic score
 * @param {Boolean} topicCompleted - Whether topic was completed
 */
exports.updateReward = async (userId, topicId, courseId, previousScore, newScore, topicCompleted) => {
  try {
    // Get state vectors
    const previousStateVector = await getStateVector(userId, courseId);
    const currentStateVector = await getStateVector(userId, courseId);
    
    // Calculate reward
    let rewardResponse;
    try {
      rewardResponse = await axios.post(`${RL_ENGINE_URL}/calculate-reward`, {
        previousScore,
        newScore,
        topicCompleted
      });
    } catch (error) {
      console.error('Error calculating reward:', error.message);
      // Fallback reward calculation
      const scoreImprovement = newScore - previousScore;
      const reward = scoreImprovement * 10 + (topicCompleted ? 20 : 0);
      rewardResponse = { data: { reward } };
    }
    
    const reward = rewardResponse.data.reward;
    
    // Update Q-table
    try {
      await axios.post(`${RL_ENGINE_URL}/update`, {
        userId,
        courseId: courseId.toUpperCase(),
        stateVector: previousStateVector,
        action: topicId.toUpperCase(),
        reward,
        nextStateVector: currentStateVector,
        topicCompleted
      });
    } catch (error) {
      console.error('Error updating Q-table:', error.message);
    }
    
    // Log reward
    await RLRewardLog.create({
      userId,
      topicId: topicId.toUpperCase(),
      courseId: courseId.toUpperCase(),
      oldScore: previousScore,
      newScore: newScore,
      reward,
      actionTaken: topicId.toUpperCase(),
      rewardType: topicCompleted ? 'completion_bonus' : 'score_improvement',
      context: {
        topicCompleted,
        scoreImprovement: newScore - previousScore
      }
    });
    
    return { reward };
  } catch (error) {
    throw error;
  }
};

/**
 * Train RL agent on historical data
 * @param {Array} episodes - Training episodes
 * @returns {Object} Training statistics
 */
exports.trainAgent = async (episodes) => {
  try {
    const response = await axios.post(`${RL_ENGINE_URL}/train`, { episodes });
    return response.data;
  } catch (error) {
    throw new Error(`RL training failed: ${error.message}`);
  }
};

/**
 * Get RL engine statistics
 * @returns {Object} Statistics
 */
exports.getStatistics = async () => {
  try {
    const response = await axios.get(`${RL_ENGINE_URL}/statistics`);
    return response.data;
  } catch (error) {
    console.error('Error getting RL statistics:', error.message);
    return null;
  }
};

module.exports.getValidTopics = getValidTopics;
module.exports.getStateVector = getStateVector;

