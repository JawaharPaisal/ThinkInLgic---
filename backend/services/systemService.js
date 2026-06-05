const TopicProgress = require('../models/TopicProgress');
const TopicDependency = require('../models/TopicDependency');
const CodingProblem = require('../models/CodingProblem');
const ProblemAttempt = require('../models/ProblemAttempt');
const AssessmentAttempt = require('../models/AssessmentAttempt');
const PlacementAnalytics = require('../models/PlacementAnalytics');
const RLRewardLog = require('../models/RLRewardLog');
const Topic = require('../models/Topic');
const Course = require('../models/Course');
const axios = require('axios');

// Update topic progress (legacy method - use specific services instead)
exports.updateTopicProgress = async (userId, topicId, updates) => {
  try {
    // This method is kept for backward compatibility
    // Prefer using mcqService or codingEvaluationService directly
    
    if (updates.mcqScore !== undefined) {
      const mcqService = require('./mcqService');
      const Topic = require('../models/Topic');
      const topic = await Topic.findOne({ topicId: topicId.toUpperCase() });
      if (topic) {
        return await mcqService.submitAssessment(userId, null, []); // This won't work properly
      }
    }
    
    if (updates.difficulty && updates.solved) {
      const codingService = require('./codingEvaluationService');
      return await codingService.updateTopicProgressFromCoding(
        userId,
        topicId,
        updates.courseId || '',
        updates.difficulty
      );
    }
    
    throw new Error('Invalid update parameters');
  } catch (error) {
    throw error;
  }
};

// Evaluate coding problem (simplified - in production, use code execution service)
exports.evaluateCodingProblem = async (problem, code, language) => {
  // This is a simplified evaluation
  // In production, you would use a code execution service like Judge0, HackerRank API, or custom Docker containers
  
  try {
    let testCasesPassed = 0;
    let status = 'pending';
    
    // Simulate test case execution
    // In production, execute code against test cases
    for (let i = 0; i < problem.testCases.length; i++) {
      const testCase = problem.testCases[i];
      // Simulate: if code contains expected output pattern, mark as passed
      // This is just a placeholder - replace with actual code execution
      if (code.includes(testCase.output) || Math.random() > 0.3) {
        testCasesPassed++;
      }
    }
    
    if (testCasesPassed === problem.testCases.length) {
      status = 'accepted';
    } else if (testCasesPassed > 0) {
      status = 'wrong_answer';
    } else {
      status = 'wrong_answer';
    }
    
    const score = status === 'accepted' ? problem.points : 0;
    
    return {
      status,
      testCasesPassed,
      totalTestCases: problem.testCases.length,
      score,
      executionTime: Math.floor(Math.random() * 1000) // Simulated
    };
  } catch (error) {
    return {
      status: 'runtime_error',
      testCasesPassed: 0,
      totalTestCases: problem.testCases.length,
      score: 0,
      executionTime: 0
    };
  }
};

// Calculate placement analytics
exports.calculatePlacementAnalytics = async (userId, courseId) => {
  try {
    const cid = String(courseId || '').toUpperCase();
    const course = await Course.findOne({ courseId: cid });
    const courseTopicIds = (course?.topics || []).map((t) => String(t).toUpperCase());

    const progress = await TopicProgress.find({ userId, courseId: cid });

    const topicIdsFromProgress = [...new Set(progress.map((p) => String(p.topicId).toUpperCase()))];
    const problemTopicIds = courseTopicIds.length > 0 ? courseTopicIds : topicIdsFromProgress;

    // Strict "topic completed" = all hard problems solved (same as TopicProgress.completed)
    const topicsFullyCompleted = progress.filter((p) => p.completed).length;
    // Topics where learner has done MCQ or any coding
    const topicsEngaged = progress.filter(
      (p) =>
        (Number(p.mcqScore) || 0) > 0 ||
        (Number(p.easyProblemsSolved) || 0) +
          (Number(p.mediumProblemsSolved) || 0) +
          (Number(p.hardProblemsSolved) || 0) >
          0
    ).length;

    const totalTopicsInCourse = Math.max(courseTopicIds.length, progress.length, 1);

    // Average topic mastery (0–1) across all course topics — counts 0 for topics not yet started
    let avgTopicMastery = 0;
    if (courseTopicIds.length > 0) {
      let sum = 0;
      for (const tid of courseTopicIds) {
        const p = progress.find((x) => String(x.topicId).toUpperCase() === tid);
        sum += p ? Math.min(1, Math.max(0, Number(p.currentScore) || 0)) : 0;
      }
      avgTopicMastery = sum / courseTopicIds.length;
    } else if (progress.length > 0) {
      avgTopicMastery =
        progress.reduce((a, p) => a + Math.min(1, Math.max(0, Number(p.currentScore) || 0)), 0) /
        progress.length;
    }

    // Calculate average MCQ score (only topics that have taken MCQ)
    const mcqScores = progress.map((p) => p.mcqScore).filter((s) => Number(s) > 0);
    const mcqAccuracy =
      mcqScores.length > 0 ? mcqScores.reduce((a, b) => a + Number(b), 0) / mcqScores.length : 0;

    // All active coding problems in this course (by course topic list, not only topics already in progress)
    const allProblems = await CodingProblem.find({
      topicId: { $in: problemTopicIds },
      isActive: true,
    });
    const problemIds = allProblems.map((p) => p.problemId);

    const solvedProblems = await ProblemAttempt.countDocuments({
      userId,
      problemId: { $in: problemIds },
      status: 'passed',
    });

    const attempts = await ProblemAttempt.find({
      userId,
      problemId: { $in: problemIds },
      status: 'passed',
    });
    const averageTimePerProblem =
      attempts.length > 0
        ? attempts.reduce((sum, a) => sum + (a.executionTime || 0), 0) / attempts.length / 1000
        : 0;

    const totalAttempts = await ProblemAttempt.countDocuments({
      userId,
      problemId: { $in: problemIds },
    });
    const codingAccuracy = totalAttempts > 0 ? solvedProblems / totalAttempts : 0;

    const topicWiseScores = new Map();
    progress.forEach((p) => {
      topicWiseScores.set(p.topicId, p.currentScore);
    });

    // Completion signal for readiness: blend mastery, engagement, and full completion (not only "all hard done")
    const engagementRatio =
      totalTopicsInCourse > 0 ? Math.min(1, topicsEngaged / totalTopicsInCourse) : 0;
    const fullCompletionRatio =
      totalTopicsInCourse > 0 ? Math.min(1, topicsFullyCompleted / totalTopicsInCourse) : 0;
    const completionRatio = Math.min(
      1,
      avgTopicMastery * 0.55 + engagementRatio * 0.3 + fullCompletionRatio * 0.15
    );

    const placementReadinessScore = Math.min(
      1,
      Math.max(0, completionRatio * 0.3 + mcqAccuracy * 0.3 + codingAccuracy * 0.4)
    );

    // Placement prediction scoring model (configurable)
    const AdminConfig = require('../models/AdminConfig');
    const modelConfig = await AdminConfig.findOne({ configType: 'PLACEMENT_MODEL' });
    const weights = modelConfig?.value?.weights || {
      readiness: 0.4,
      mcq: 0.2,
      coding: 0.3,
      completion: 0.1
    };
    const thresholds = modelConfig?.value?.thresholds || {
      high: 0.75,
      medium: 0.5
    };

    const predictionScore = Math.min(1, Math.max(0, (
      placementReadinessScore * weights.readiness +
      mcqAccuracy * weights.mcq +
      codingAccuracy * weights.coding +
      completionRatio * weights.completion
    )));

    let predictionLabel = 'low';
    if (predictionScore >= thresholds.high) {
      predictionLabel = 'high';
    } else if (predictionScore >= thresholds.medium) {
      predictionLabel = 'medium';
    }
    
    // Identify strengths and weaknesses
    const strengths = [];
    const weaknesses = [];
    topicWiseScores.forEach((score, topicId) => {
      if (score >= 0.7) {
        strengths.push(topicId);
      } else if (score < 0.5) {
        weaknesses.push(topicId);
      }
    });
    
    // Create or update analytics (courseId key must match uppercase used on read paths)
    let analytics = await PlacementAnalytics.findOne({ userId, courseId: cid });
    if (analytics) {
      analytics.codingAccuracy = codingAccuracy;
      analytics.mcqAccuracy = mcqAccuracy;
      analytics.averageTimePerProblem = averageTimePerProblem;
      analytics.placementReadinessScore = placementReadinessScore;
      analytics.predictionScore = predictionScore;
      analytics.predictionLabel = predictionLabel;
      analytics.topicWiseScores = Object.fromEntries(topicWiseScores);
      analytics.strengths = strengths;
      analytics.weakAreas = weaknesses;
      analytics.topicsCompleted = topicsFullyCompleted;
      analytics.topicsEngaged = topicsEngaged;
      analytics.totalTopics = totalTopicsInCourse;
      analytics.codingProblemsSolved = solvedProblems;
      analytics.totalCodingProblems = allProblems.length;
      analytics.updatedAt = new Date();
      await analytics.save();
    } else {
      analytics = await PlacementAnalytics.create({
        userId,
        courseId: cid,
        codingAccuracy,
        mcqAccuracy,
        averageTimePerProblem,
        placementReadinessScore,
        predictionScore,
        predictionLabel,
        topicWiseScores: Object.fromEntries(topicWiseScores),
        strengths,
        weakAreas: weaknesses,
        topicsCompleted: topicsFullyCompleted,
        topicsEngaged,
        totalTopics: totalTopicsInCourse,
        codingProblemsSolved: solvedProblems,
        totalCodingProblems: allProblems.length,
      });
    }
    
    return analytics;
  } catch (error) {
    throw error;
  }
};

// Get valid topics for recommendation (considering dependencies and completion)
exports.getValidTopicsForRecommendation = async (userId, courseId) => {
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
    const completedTopicIds = new Set(
      progress.filter(p => p.completed).map(p => p.topicId)
    );
    
    // Get all dependencies
    const dependencies = await TopicDependency.find({
      topicId: { $in: allTopics.map(t => t.topicId) }
    });
    
    const dependencyMap = new Map();
    dependencies.forEach(dep => {
      dependencyMap.set(dep.topicId, dep.dependsOn);
    });
    
    // Filter valid topics
    const validTopics = allTopics.filter(topic => {
      const topicId = topic.topicId;
      
      // Skip if already completed
      if (completedTopicIds.has(topicId)) {
        return false;
      }
      
      // Check prerequisites
      const prerequisites = dependencyMap.get(topicId) || [];
      const allPrerequisitesMet = prerequisites.every(prereqId => completedTopicIds.has(prereqId));
      
      return allPrerequisitesMet;
    });
    
    return validTopics;
  } catch (error) {
    throw error;
  }
};

// Call RL engine for recommendation
exports.getRLRecommendation = async (userId, courseId) => {
  try {
    const rlService = require('./rlService');
    return await rlService.getRecommendation(userId, courseId);
  } catch (error) {
    throw error;
  }
};
