const LearningPathTemplate = require('../models/LearningPathTemplate');
const LearningPath = require('../models/LearningPath');
const PlacementAnalytics = require('../models/PlacementAnalytics');
const RLRecommendation = require('../models/RLRecommendation');
const Topic = require('../models/Topic');
const TopicDependency = require('../models/TopicDependency');
const TopicProgress = require('../models/TopicProgress');
const systemService = require('./systemService');

const RECOMMENDATION_TTL_HOURS = 6;

function hoursDiff(date) {
  const now = Date.now();
  return (now - new Date(date).getTime()) / (1000 * 60 * 60);
}

function computeWeakTopicsFromProgress(progressList) {
  const scored = progressList
    .map((p) => ({ topicId: p.topicId, score: p.currentScore || 0 }))
    .sort((a, b) => a.score - b.score);
  return scored.slice(0, 5).map((item) => item.topicId);
}

async function getFreshRecommendation(userId, courseId) {
  const latest = await RLRecommendation.findOne({
    userId,
    courseId: courseId.toUpperCase()
  }).sort({ createdAt: -1 });

  if (latest && hoursDiff(latest.createdAt) <= RECOMMENDATION_TTL_HOURS) {
    return latest;
  }

  const recommendation = await systemService.getRLRecommendation(userId, courseId);
  if (!recommendation?.recommendedTopicId) {
    return latest || null;
  }

  return RLRecommendation.create({
    userId,
    courseId: courseId.toUpperCase(),
    recommendedTopic: recommendation.recommendedTopicId,
    stateVector: recommendation.stateVector || {},
    qValue: recommendation.qValue || 0,
    confidence: recommendation.confidence || 0.5,
    reason: recommendation.reason || 'Adaptive path refresh',
    modelVersion: 'DQN_v1'
  });
}

async function buildPathItems(template, topicsMap, progressMap, dependencyMap) {
  const threshold = template.rules?.masteryScoreThreshold ?? 0.8;
  const requireHard = template.rules?.requireHardCompletion ?? true;

  return template.path
    .slice()
    .sort((a, b) => a.order - b.order)
    .map((item, index) => {
      const topicId = item.topicId;
      const topic = topicsMap.get(topicId);
      const progress = progressMap.get(topicId);
      const hasHardRequirement = requireHard && (progress?.hardProblemsTotal || 0) > 0;
      const masteryMet = progress
        ? (progress.currentScore >= threshold)
          && (!hasHardRequirement || progress.hardProblemsSolved >= progress.hardProblemsTotal)
        : false;
      const completed = progress?.completed || masteryMet;
      let status = 'pending';
      if (completed) {
        status = 'completed';
      } else if (progress && (progress.mcqScore > 0 || progress.easyProblemsSolved > 0
        || progress.mediumProblemsSolved > 0 || progress.hardProblemsSolved > 0)) {
        status = 'in_progress';
      }

      return {
        order: index + 1,
        topicId,
        topicName: topic?.topicName || topicId,
        status,
        masteryScore: progress?.currentScore || 0,
        prerequisites: dependencyMap.get(topicId) || [],
        startedAt: progress?.lastUpdated,
        completedAt: progress?.completedAt
      };
    });
}

async function getValidTopics(courseId, completedTopics, dependencyMap) {
  const topics = await Topic.find({ courseId: courseId.toUpperCase(), isActive: true });
  return topics
    .map((topic) => topic.topicId)
    .filter((topicId) => {
      if (completedTopics.has(topicId)) {
        return false;
      }
      const prerequisites = dependencyMap.get(topicId) || [];
      return prerequisites.every((prereq) => completedTopics.has(prereq));
    });
}

exports.generateAdaptivePath = async (userId, courseId) => {
  const template = await LearningPathTemplate.findOne({
    courseId: courseId.toUpperCase(),
    isActive: true
  }).sort({ createdAt: -1 });

  if (!template) {
    return null;
  }

  const [topics, progressList, dependencies, analytics] = await Promise.all([
    Topic.find({ topicId: { $in: template.path.map((item) => item.topicId) } }),
    TopicProgress.find({ userId, courseId: courseId.toUpperCase() }),
    TopicDependency.find({ topicId: { $in: template.path.map((item) => item.topicId) } }),
    PlacementAnalytics.findOne({ userId, courseId: courseId.toUpperCase() })
  ]);

  const topicsMap = new Map();
  topics.forEach((topic) => topicsMap.set(topic.topicId, topic));

  const progressMap = new Map();
  progressList.forEach((p) => progressMap.set(p.topicId, p));

  const dependencyMap = new Map();
  dependencies.forEach((d) => dependencyMap.set(d.topicId, d.dependsOn || []));

  const pathItems = await buildPathItems(template, topicsMap, progressMap, dependencyMap);

  const completedTopics = new Set(
    progressList.filter((p) => p.completed).map((p) => p.topicId)
  );

  const validTopics = await getValidTopics(courseId, completedTopics, dependencyMap);
  const recommendation = await getFreshRecommendation(userId, courseId);
  const recommendedTopic = recommendation?.recommendedTopic;

  const weakAreas = analytics?.weakAreas?.length
    ? analytics.weakAreas
    : computeWeakTopicsFromProgress(progressList);

  const candidateTopics = [];
  if (recommendedTopic && validTopics.includes(recommendedTopic)) {
    candidateTopics.push(recommendedTopic);
  }

  weakAreas.forEach((topicId) => {
    if (validTopics.includes(topicId) && !candidateTopics.includes(topicId)) {
      candidateTopics.push(topicId);
    }
  });

  pathItems.forEach((item) => {
    if (validTopics.includes(item.topicId) && !candidateTopics.includes(item.topicId)) {
      candidateTopics.push(item.topicId);
    }
  });

  const nextUp = candidateTopics.slice(0, 5);

  const learningPath = await LearningPath.findOneAndUpdate(
    { userId, courseId: courseId.toUpperCase() },
    {
      userId,
      courseId: courseId.toUpperCase(),
      path: pathItems.map((item) => ({
        topicId: item.topicId,
        status: item.status,
        order: item.order,
        startedAt: item.startedAt,
        completedAt: item.completedAt
      })),
      generatedBy: 'RL_AGENT',
      currentTopicIndex: Math.max(0, pathItems.findIndex((item) => item.status !== 'completed')),
      lastUpdated: new Date()
    },
    { new: true, upsert: true }
  );

  return {
    template: {
      templateId: template.templateId,
      name: template.name,
      description: template.description,
      rules: template.rules
    },
    path: pathItems,
    nextUp,
    recommendation,
    analytics: analytics
      ? {
          placementReadinessScore: analytics.placementReadinessScore,
          weakAreas: analytics.weakAreas || [],
          strongAreas: analytics.strongAreas || []
        }
      : null,
    learningPathId: learningPath._id
  };
};
