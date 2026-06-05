const systemService = require('../services/systemService');
const RLRecommendation = require('../models/RLRecommendation');
const RLRewardLog = require('../models/RLRewardLog');
const ActivityLog = require('../models/ActivityLog');

exports.updateTopicProgress = async (req, res) => {
  try {
    const { topicId, updates } = req.body;
    const progress = await systemService.updateTopicProgress(req.user.userId, topicId, updates);
    
    // Log activity
    await ActivityLog.create({
      userId: req.user.userId,
      action: 'VIEWED_PROGRESS',
      resourceType: 'topic',
      resourceId: topicId,
      metadata: { updates },
      organizationId: req.user.organizationId,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    });
    
    res.json({ message: 'Topic progress updated', progress });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.generateRecommendation = async (req, res) => {
  try {
    const user = req.user;
    if (!user.enrolledCourses || user.enrolledCourses.length === 0) {
      return res.status(404).json({ message: 'No course assigned' });
    }
    
    const courseId = user.enrolledCourses[0];
    const recommendation = await systemService.getRLRecommendation(user.userId, courseId);
    
    // Save recommendation
    const savedRecommendation = await RLRecommendation.create({
      userId: user.userId,
      courseId: courseId.toUpperCase(),
      recommendedTopic: recommendation.recommendedTopicId,
      stateVector: recommendation.stateVector || {},
      qValue: recommendation.qValue || 0,
      confidence: recommendation.confidence || 0.5,
      reason: recommendation.reason || 'AI recommendation',
      modelVersion: 'DQN_v1'
    });
    
    // Log activity
    await ActivityLog.create({
      userId: user.userId,
      action: 'VIEWED_RECOMMENDATION',
      resourceType: 'recommendation',
      resourceId: savedRecommendation._id.toString(),
      metadata: { recommendedTopic: recommendation.recommendedTopicId },
      organizationId: user.organizationId,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    });
    
    res.json({ message: 'Recommendation generated', recommendation: savedRecommendation });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.logReward = async (req, res) => {
  try {
    const { topicId, rewardType, rewardValue, previousScore, newScore, context, actionTaken } = req.body;
    
    const user = req.user;
    if (!user.enrolledCourses || user.enrolledCourses.length === 0) {
      return res.status(404).json({ message: 'No course assigned' });
    }
    
    const courseId = user.enrolledCourses[0];
    
    const rewardLog = await RLRewardLog.create({
      userId: user.userId,
      topicId: topicId.toUpperCase(),
      courseId: courseId.toUpperCase(),
      rewardType: rewardType || 'score_improvement',
      reward: rewardValue,
      oldScore: previousScore,
      newScore: newScore,
      actionTaken: actionTaken || topicId.toUpperCase(),
      context: context || {}
    });
    
    res.json({ message: 'Reward logged', rewardLog });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updatePlacementAnalytics = async (req, res) => {
  try {
    const user = req.user;
    if (!user.enrolledCourses || user.enrolledCourses.length === 0) {
      return res.status(404).json({ message: 'No course assigned' });
    }
    
    const courseId = String(user.enrolledCourses[0]).toUpperCase();
    const analytics = await systemService.calculatePlacementAnalytics(user.userId, courseId);
    
    // Log activity
    await ActivityLog.create({
      userId: user.userId,
      action: 'VIEWED_ANALYTICS',
      resourceType: 'system',
      metadata: { placementScore: analytics.placementReadinessScore },
      organizationId: user.organizationId,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    });
    
    res.json({ message: 'Placement analytics updated', analytics });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
