const Course = require('../models/Course');
const mongoose = require('mongoose');
const Topic = require('../models/Topic');
const Assessment = require('../models/Assessment');
const AssessmentAttempt = require('../models/AssessmentAttempt');
const CodingProblem = require('../models/CodingProblem');
const ProblemAttempt = require('../models/ProblemAttempt');
const TopicProgress = require('../models/TopicProgress');
const TopicDependency = require('../models/TopicDependency');
const RLRecommendation = require('../models/RLRecommendation');
const PlacementAnalytics = require('../models/PlacementAnalytics');
const Certificate = require('../models/Certificate');
const Lesson = require('../models/Lesson');
const LearningPathTemplate = require('../models/LearningPathTemplate');
const adaptivePathService = require('../services/adaptivePathService');
const ActivityLog = require('../models/ActivityLog');
const Notification = require('../models/Notification');
const systemService = require('../services/systemService');
const mcqService = require('../services/mcqService');
const codingEvaluationService = require('../services/codingEvaluationService');
const certificateService = require('../services/certificateService');
const { runTestCase } = require('../services/dockerRunner');

// Get assigned course
exports.getAssignedCourse = async (req, res) => {
  try {
    const user = req.user;
    if (!user.enrolledCourses || user.enrolledCourses.length === 0) {
      return res.status(404).json({ message: 'No course assigned' });
    }

    // Get the first enrolled course (can be extended to support multiple)
    const courseId = user.enrolledCourses[0];
    const course = await Course.findOne({ courseId });

    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    // Get topics for the course
    const topics = await Topic.find({
      topicId: { $in: course.topics },
      isActive: true
    }).sort('order');

    res.json({ course: { ...course.toObject(), topics } });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get topics
exports.getTopics = async (req, res) => {
  try {
    const user = req.user;
    if (!user.enrolledCourses || user.enrolledCourses.length === 0) {
      return res.status(404).json({ message: 'No course assigned' });
    }

    const courseId = user.enrolledCourses[0];
    const course = await Course.findOne({ courseId });

    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    const topics = await Topic.find({
      topicId: { $in: course.topics },
      isActive: true
    }).sort('order');

    // Get progress for each topic
    const topicsWithProgress = await Promise.all(
      topics.map(async (topic) => {
        const progress = await TopicProgress.findOne({
          userId: user.userId,
          topicId: topic.topicId
        });
        return {
          ...topic.toObject(),
          progress: progress || null
        };
      })
    );

    res.json({ topics: topicsWithProgress });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get single topic
exports.getTopic = async (req, res) => {
  try {
    const topic = await Topic.findOne({ topicId: req.params.id });
    if (!topic) {
      return res.status(404).json({ message: 'Topic not found' });
    }

    const progress = await TopicProgress.findOne({
      userId: req.user.userId,
      topicId: topic.topicId
    });

    res.json({ topic, progress });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get lessons for a topic
exports.getLessons = async (req, res) => {
  try {
    const { topicId } = req.params;
    const lessons = await Lesson.find({
      topicId: topicId.toUpperCase(),
      isActive: true
    }).sort({ order: 1 });
    res.json({ lessons });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get learning path for student
exports.getLearningPath = async (req, res) => {
  try {
    const user = req.user;
    if (!user.enrolledCourses || user.enrolledCourses.length === 0) {
      return res.status(404).json({ message: 'No course assigned' });
    }

    const courseId = user.enrolledCourses[0];
    const template = await LearningPathTemplate.findOne({
      courseId: courseId.toUpperCase(),
      isActive: true
    }).sort({ createdAt: -1 });

    if (!template) {
      return res.status(404).json({ message: 'No learning path template found' });
    }

    const topicIds = template.path
      .sort((a, b) => a.order - b.order)
      .map((item) => item.topicId);

    const topics = await Topic.find({ topicId: { $in: topicIds } });
    const dependencies = await TopicDependency.find({ topicId: { $in: topicIds } });
    const progress = await TopicProgress.find({ userId: user.userId, courseId });

    const progressMap = new Map();
    progress.forEach((p) => progressMap.set(p.topicId, p));

    const topicsMap = new Map();
    topics.forEach((t) => topicsMap.set(t.topicId, t));

    const dependencyMap = new Map();
    dependencies.forEach((d) => dependencyMap.set(d.topicId, d.dependsOn || []));

    const threshold = template.rules?.masteryScoreThreshold ?? 0.8;
    const requireHard = template.rules?.requireHardCompletion ?? true;

    const pathWithStatus = topicIds.map((topicId, index) => {
      const topic = topicsMap.get(topicId);
      const p = progressMap.get(topicId);
      const hasHardRequirement = requireHard && (p?.hardProblemsTotal || 0) > 0;
      const masteryMet = p
        ? (p.currentScore >= threshold)
          && (!hasHardRequirement || p.hardProblemsSolved >= p.hardProblemsTotal)
        : false;
      const completed = p?.completed || masteryMet;
      let status = 'pending';
      if (completed) {
        status = 'completed';
      } else if (p && (p.mcqScore > 0 || p.easyProblemsSolved > 0 || p.mediumProblemsSolved > 0 || p.hardProblemsSolved > 0)) {
        status = 'in_progress';
      }

      return {
        order: index + 1,
        topicId,
        topicName: topic?.topicName || topicId,
        status,
        masteryScore: p?.currentScore || 0,
        prerequisites: dependencyMap.get(topicId) || []
      };
    });

    res.json({
      template: {
        templateId: template.templateId,
        name: template.name,
        description: template.description,
        rules: template.rules
      },
      path: pathWithStatus
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get adaptive learning path based on RL + analytics
exports.getAdaptivePath = async (req, res) => {
  try {
    const user = req.user;
    if (!user.enrolledCourses || user.enrolledCourses.length === 0) {
      return res.status(404).json({ message: 'No course assigned' });
    }

    const courseId = user.enrolledCourses[0];
    const adaptivePath = await adaptivePathService.generateAdaptivePath(user.userId, courseId);

    if (!adaptivePath) {
      return res.status(404).json({ message: 'No learning path template found' });
    }

    res.json(adaptivePath);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Accept recommendation
exports.acceptRecommendation = async (req, res) => {
  try {
    const { recommendationId } = req.body;
    if (!recommendationId) {
      return res.status(400).json({ message: 'recommendationId is required' });
    }

    const recommendation = await RLRecommendation.findOneAndUpdate(
      { _id: recommendationId, userId: req.user.userId },
      { isAccepted: true, acceptedAt: new Date() },
      { new: true }
    );

    if (!recommendation) {
      return res.status(404).json({ message: 'Recommendation not found' });
    }

    await ActivityLog.create({
      userId: req.user.userId,
      action: 'ACCEPTED_RECOMMENDATION',
      resourceType: 'recommendation',
      resourceId: recommendation._id.toString(),
      metadata: { recommendedTopic: recommendation.recommendedTopic },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    });

    res.json({ message: 'Recommendation accepted', recommendation });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Notifications
exports.getNotifications = async (req, res) => {
  try {
    const user = req.user;
    const courseIds = user.enrolledCourses || [];
    const groupIds = user.groups || [];

    const notifications = await Notification.find({
      status: 'active',
      targetRole: { $in: ['all', 'student'] },
      $and: [
        {
          $or: [
            { organizationId: { $exists: false } },
            { organizationId: null },
            { organizationId: user.organizationId }
          ]
        },
        {
          $or: [
            { courseId: { $exists: false } },
            { courseId: null },
            { courseId: { $in: courseIds } }
          ]
        },
        {
          $or: [
            { groupId: { $exists: false } },
            { groupId: null },
            { groupId: { $in: groupIds } }
          ]
        },
        {
          $or: [
            { userId: { $exists: false } },
            { userId: null },
            { userId: user.userId }
          ]
        }
      ]
    }).sort({ createdAt: -1 });

    const results = notifications.map((item) => ({
      ...item.toObject(),
      isRead: item.readBy?.some((entry) => entry.userId === user.userId) || false
    }));

    res.json({ notifications: results });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.markNotificationRead = async (req, res) => {
  try {
    const { id } = req.params;
    const notification = await Notification.findOneAndUpdate(
      { notificationId: id },
      { $addToSet: { readBy: { userId: req.user.userId, readAt: new Date() } } },
      { new: true }
    );
    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    await ActivityLog.create({
      userId: req.user.userId,
      action: 'NOTIFICATION_READ',
      resourceType: 'notification',
      resourceId: notification.notificationId,
      organizationId: req.user.organizationId,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    });

    res.json({ message: 'Notification marked as read' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get assessment for a topic
exports.getAssessment = async (req, res) => {
  try {
    const { topicId } = req.params;
    const assessment = await Assessment.findOne({
      topicsCovered: topicId.toUpperCase(),
      isActive: true
    });

    if (!assessment) {
      return res.status(404).json({ message: 'Assessment not found for this topic' });
    }

    // Check if already attempted
    const previousAttempt = await AssessmentAttempt.findOne({
      userId: req.user.userId,
      assessmentId: assessment.assessmentId
    }).sort({ completedAt: -1 });

    const attemptsCount = await AssessmentAttempt.countDocuments({
      userId: req.user.userId,
      assessmentId: assessment.assessmentId
    });

    if (assessment.maxAttempts && attemptsCount >= assessment.maxAttempts) {
      return res.status(403).json({ message: 'Maximum attempts reached for this assessment.' });
    }

    if (assessment.cooldownMinutes && previousAttempt?.completedAt) {
      const cooldownMs = assessment.cooldownMinutes * 60 * 1000;
      const elapsed = Date.now() - new Date(previousAttempt.completedAt).getTime();
      if (elapsed < cooldownMs) {
        return res.status(403).json({
          message: 'Cooldown period active before next attempt.',
          remainingSeconds: Math.ceil((cooldownMs - elapsed) / 1000)
        });
      }
    }

    const shuffleArray = (items) => {
      const result = [...items];
      for (let i = result.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
      }
      return result;
    };

    const legacyIdMap = new Map();
    assessment.questions.forEach((question, index) => {
      if (!question.questionId) {
        legacyIdMap.set(question, `Q${assessment.assessmentId}-${index + 1}`);
      }
    });

    let questions = [...assessment.questions];
    if (assessment.useQuestionPool && assessment.questionPools?.length) {
      const poolQuestions = assessment.questionPools
        .flatMap((pool) => pool.questions || [])
        .filter((question) => assessment.topicsCovered?.length
          ? assessment.topicsCovered.includes(question.topicId)
          : true);
      const poolSize = assessment.poolSize && assessment.poolSize > 0
        ? Math.min(assessment.poolSize, poolQuestions.length)
        : Math.min(
          (assessment.questionsPerTopic || 0) * (assessment.topicsCovered?.length || 1),
          poolQuestions.length
        );
      questions = shuffleArray(poolQuestions).slice(0, poolSize);
    } else if (assessment.randomizeQuestions) {
      questions = shuffleArray(questions);
    }

    // Return questions without correct answers
    const questionsForStudent = questions.map((q, index) => {
      const questionId = q.questionId || legacyIdMap.get(q) || `Q${assessment.assessmentId}-${index + 1}`;
      const optionOrder = assessment.shuffleOptions
        ? shuffleArray(q.options.map((_, index) => index))
        : q.options.map((_, index) => index);

      return {
        questionId,
        questionText: q.questionText,
        options: optionOrder.map((index) => q.options[index]),
        optionOrder,
        points: q.points
      };
    });

    res.json({
      assessment: {
        assessmentId: assessment.assessmentId,
        name: assessment.name,
        description: assessment.description,
        questions: questionsForStudent,
        totalQuestions: questionsForStudent.length,
        totalPoints: questionsForStudent.reduce((sum, q) => sum + (q.points || 0), 0),
        durationMinutes: assessment.durationMinutes,
        maxAttempts: assessment.maxAttempts,
        attemptsUsed: attemptsCount,
        useQuestionPool: assessment.useQuestionPool || false,
        cooldownMinutes: assessment.cooldownMinutes || 0,
        attemptPenaltyPercent: assessment.attemptPenaltyPercent || 0
      },
      previousAttempt: previousAttempt || null
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Submit assessment
exports.submitAssessment = async (req, res) => {
  try {
    const { assessmentId } = req.params;
    const { answers } = req.body;

    const normalizedAssessmentId = String(assessmentId || '').toUpperCase();
    const assessment = await Assessment.findOne({ assessmentId: normalizedAssessmentId });
    if (!assessment) {
      return res.status(404).json({ message: 'Assessment not found' });
    }

    const attemptsCount = await AssessmentAttempt.countDocuments({
      userId: req.user.userId,
      assessmentId: assessment.assessmentId
    });

    if (assessment.maxAttempts && attemptsCount >= assessment.maxAttempts) {
      return res.status(403).json({ message: 'Maximum attempts reached for this assessment.' });
    }

    const previousAttempt = await AssessmentAttempt.findOne({
      userId: req.user.userId,
      assessmentId: assessment.assessmentId
    }).sort({ completedAt: -1 });

    if (assessment.cooldownMinutes && previousAttempt?.completedAt) {
      const cooldownMs = assessment.cooldownMinutes * 60 * 1000;
      const elapsed = Date.now() - new Date(previousAttempt.completedAt).getTime();
      if (elapsed < cooldownMs) {
        return res.status(403).json({
          message: 'Cooldown period active before next attempt.',
          remainingSeconds: Math.ceil((cooldownMs - elapsed) / 1000)
        });
      }
    }

    const safeAnswers = Array.isArray(answers)
      ? answers.map((a) => ({
        ...a,
        questionId: a?.questionId ? String(a.questionId) : a?.questionId,
        selectedAnswer: a?.selectedAnswer === null || a?.selectedAnswer === undefined
          ? a?.selectedAnswer
          : Number(a.selectedAnswer),
      }))
      : [];

    const result = await mcqService.submitAssessment(
      req.user.userId,
      assessment.assessmentId,
      safeAnswers
    );

    res.json({
      message: 'Assessment submitted successfully',
      attempt: {
        assessmentId: result.attempt.assessmentId,
        overallScore: result.evaluation.overallScore,
        percentage: result.attempt.percentage,
        topicWiseScore: result.evaluation.topicWiseScore
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const normalizeLanguage = (language) => {
  const normalized = String(language || '').toLowerCase();
  if (normalized === 'javascript' || normalized === 'js') return 'JavaScript';
  if (normalized === 'python' || normalized === 'py') return 'Python';
  if (normalized === 'java') return 'Java';
  if (normalized === 'c++' || normalized === 'cpp') return 'C++';
  if (normalized === 'c') return 'C';
  return language;
};

exports.compileCodingProblem = async (req, res) => {
  try {
    const { problemId: idParam } = req.params;
    const { code, language, input } = req.body;
    if (!code || !language) {
      return res.status(400).json({ message: 'Code and language are required' });
    }

    const query = mongoose.Types.ObjectId.isValid(idParam) && idParam.length === 24
      ? { $or: [{ problemId: idParam.toUpperCase() }, { _id: idParam }] }
      : { problemId: idParam.toUpperCase() };
    const problem = await CodingProblem.findOne(query);
    if (!problem) {
      return res.status(404).json({ message: 'Coding problem not found' });
    }

    const result = await runTestCase({
      language: normalizeLanguage(language),
      code,
      input: input || '',
      timeLimitSeconds: problem.timeLimit,
      memoryLimitMb: problem.memoryLimit
    });

    res.json({
      output: result.stdout,
      error: result.stderr,
      status: result.status
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.evaluateCodingProblem = async (req, res) => {
  try {
    const { problemId: idParam } = req.params;
    const { code, language } = req.body;
    if (!code || !language) {
      return res.status(400).json({ message: 'Code and language are required' });
    }

    const query = mongoose.Types.ObjectId.isValid(idParam) && idParam.length === 24
      ? { $or: [{ problemId: idParam.toUpperCase() }, { _id: idParam }] }
      : { problemId: idParam.toUpperCase() };
    const problem = await CodingProblem.findOne(query);
    if (!problem) {
      return res.status(404).json({ message: 'Coding problem not found' });
    }

    const evaluation = await codingEvaluationService.evaluateCodingProblem(
      problem,
      code,
      normalizeLanguage(language)
    );

    const { attempt: savedAttempt } = await codingEvaluationService.persistCodingAttempt(
      req.user.userId,
      problem,
      code,
      normalizeLanguage(language),
      evaluation
    );

    const visibleResults = (evaluation.results || []).filter((result) => !result.isHidden);
    const hiddenResults = (evaluation.results || []).filter((result) => result.isHidden);
    const hiddenPassed = hiddenResults.filter((result) => result.passed).length;
    const totalTests = evaluation.totalTestCases || evaluation.results?.length || 0;
    const scorePercent = totalTests > 0
      ? Math.round((evaluation.testCasesPassed / totalTests) * 100)
      : 0;

    res.json({
      summary: {
        status: evaluation.status,
        testCasesPassed: evaluation.testCasesPassed,
        totalTestCases: totalTests,
        hiddenPassed,
        hiddenTotal: hiddenResults.length,
        scorePercent
      },
      results: visibleResults.map((result) => ({
        input: result.input,
        expectedOutput: result.expectedOutput,
        actualOutput: result.actualOutput,
        stderr: result.stderr,
        passed: result.passed,
        status: result.status
      })),
      savedAttempt: {
        status: savedAttempt.status,
        attempts: savedAttempt.attempts,
        testCasesPassed: savedAttempt.testCasesPassed,
        totalTestCases: savedAttempt.totalTestCases,
        language: savedAttempt.language
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get coding problems for a topic
exports.getCodingProblems = async (req, res) => {
  try {
    const { topicId } = req.params;
    const { difficulty } = req.query;

    const query = { topicId: topicId.toUpperCase(), isActive: true };
    if (difficulty) {
      query.difficulty = difficulty;
    }

    const problems = await CodingProblem.find(query).sort({ createdAt: -1 });

    // Get user attempts
    const problemsWithAttempts = await Promise.all(
      problems.map(async (problem) => {
        const attempts = await ProblemAttempt.find({
          userId: req.user.userId,
          problemId: problem.problemId
        }).sort({ lastAttemptAt: -1 });

        const last = attempts[0] || null;
        const solved = last?.status === 'passed';
        const evalCount = last?.attempts ?? 0;
        let codingUiState = 'not_started';
        if (last) {
          codingUiState = solved ? 'solved' : 'retry';
        }

        let lastAttemptPublic = null;
        if (last) {
          lastAttemptPublic = last.toObject();
          delete lastAttemptPublic.code;
        }

        return {
          ...problem.toObject(),
          attempts: evalCount,
          solved,
          codingUiState,
          lastAttempt: lastAttemptPublic
        };
      })
    );

    res.json({ problems: problemsWithAttempts });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get single coding problem
exports.getCodingProblem = async (req, res) => {
  try {
    const { id } = req.params;
    const query = mongoose.Types.ObjectId.isValid(id) && id.length === 24
      ? { $or: [{ problemId: id }, { _id: id }] }
      : { problemId: id };

    const problem = await CodingProblem.findOne(query);
    if (!problem) {
      return res.status(404).json({ message: 'Coding problem not found' });
    }

    // Get user attempts
    const attempts = await ProblemAttempt.find({
      userId: req.user.userId,
      problemId: problem.problemId
    }).sort({ lastAttemptAt: -1 });

    // Hide hidden test cases
    const visibleTestCases = problem.testCases.filter(tc => !tc.isHidden);

    res.json({
      problem: {
        ...problem.toObject(),
        testCases: visibleTestCases
      },
      attempts
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Submit coding problem
exports.submitCodingProblem = async (req, res) => {
  try {
    const { problemId: idParam } = req.params;
    const { code, language } = req.body;

    // Resolve parameter to actual problemId
    const query = mongoose.Types.ObjectId.isValid(idParam) && idParam.length === 24
      ? { $or: [{ problemId: idParam }, { _id: idParam }] }
      : { problemId: idParam };

    const problem = await CodingProblem.findOne(query);
    if (!problem) {
      return res.status(404).json({ message: 'Coding problem not found' });
    }

    const result = await codingEvaluationService.submitCodingProblem(
      req.user.userId,
      problem.problemId, // Use the resolved custom ID
      code,
      language
    );

    res.json({
      message: 'Problem submitted successfully',
      attempt: {
        problemId: result.attempt.problemId,
        status: result.evaluation.status,
        testCasesPassed: result.evaluation.testCasesPassed,
        totalTestCases: result.evaluation.totalTestCases,
        score: result.evaluation.score,
        attempts: result.attempt.attempts
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get progress
exports.getProgress = async (req, res) => {
  try {
    const user = req.user;
    if (!user.enrolledCourses || user.enrolledCourses.length === 0) {
      return res.status(404).json({ message: 'No course assigned' });
    }

    const courseId = user.enrolledCourses[0];
    const progress = await TopicProgress.find({
      userId: user.userId,
      courseId
    });

    // Populate topic names
    const progressWithTopics = await Promise.all(
      progress.map(async (p) => {
        const topic = await Topic.findOne({ topicId: p.topicId });
        return {
          ...p.toObject(),
          topicName: topic?.topicName || 'Unknown'
        };
      })
    );

    res.json({ progress: progressWithTopics });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get topic progress
exports.getTopicProgress = async (req, res) => {
  try {
    const { topicId } = req.params;
    const progress = await TopicProgress.findOne({
      userId: req.user.userId,
      topicId: topicId.toUpperCase()
    });

    if (!progress) {
      return res.status(404).json({ message: 'Progress not found' });
    }

    const topic = await Topic.findOne({ topicId: topicId.toUpperCase() });

    res.json({
      progress: {
        ...progress.toObject(),
        topicName: topic?.topicName || 'Unknown'
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get recommendation
exports.getRecommendation = async (req, res) => {
  try {
    const user = req.user;
    if (!user.enrolledCourses || user.enrolledCourses.length === 0) {
      return res.status(404).json({ message: 'No course assigned' });
    }

    const courseId = user.enrolledCourses[0];

    // Get latest recommendation
    const recommendation = await RLRecommendation.findOne({
      userId: user.userId,
      courseId
    }).sort({ createdAt: -1 });

    if (!recommendation) {
      return res.status(404).json({ message: 'No recommendation available' });
    }

    // Get topic details
    const topic = await Topic.findOne({ topicId: recommendation.recommendedTopic });

    res.json({
      recommendation: {
        ...recommendation.toObject(),
        recommendedTopicDetails: topic ? {
          topicId: topic.topicId,
          topicName: topic.topicName,
          description: topic.description
        } : null
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get placement analytics
exports.getPlacementAnalytics = async (req, res) => {
  try {
    const user = req.user;
    if (!user.enrolledCourses || user.enrolledCourses.length === 0) {
      return res.status(404).json({ message: 'No course assigned' });
    }

    const courseId = String(user.enrolledCourses[0]).toUpperCase();

    // Always recalculate from live TopicProgress / ProblemAttempt so scores are not stuck at initial zeros.
    const analytics = await systemService.calculatePlacementAnalytics(user.userId, courseId);

    res.json({ analytics });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get certificates
exports.getCertificates = async (req, res) => {
  try {
    const certificates = await Certificate.find({ userId: req.user.userId })
      .sort({ issuedAt: -1 });
    res.json({ certificates });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Check eligibility and auto-generate certificate for a course
// POST /student/certificates/generate
exports.generateCertificate = async (req, res) => {
  try {
    const { courseId } = req.body;
    if (!courseId) {
      return res.status(400).json({ message: 'courseId is required' });
    }

    const userId = req.user.userId;

    // Check if already issued
    const existing = await Certificate.findOne({
      userId,
      courseId: courseId.toUpperCase(),
      status: 'active',
    });
    if (existing) {
      return res.json({ certificate: existing, alreadyIssued: true });
    }

    // Verify eligibility: all topics in the course must be completed
    const topics = await Topic.find({ courseId: courseId.toUpperCase() });
    if (topics.length === 0) {
      return res.status(400).json({ message: 'No topics found for this course' });
    }

    const topicIds = topics.map((t) => t.topicId);
    const progressDocs = await TopicProgress.find({
      userId,
      topicId: { $in: topicIds },
    });

    const completedIds = new Set(progressDocs.filter((p) => p.completed).map((p) => p.topicId));
    const allCompleted = topicIds.every((tid) => completedIds.has(tid));

    if (!allCompleted) {
      const remaining = topicIds.filter((tid) => !completedIds.has(tid));
      return res.status(403).json({
        message: 'Course not fully completed yet',
        completedTopics: completedIds.size,
        totalTopics: topicIds.length,
        remainingTopics: remaining,
      });
    }

    const cert = await certificateService.ensureCertificate({
      userId,
      courseId,
      issuedByUserId: 'system',
      issuedByName: 'ThinkInLogic Platform',
    });

    res.status(201).json({ certificate: cert, alreadyIssued: false });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Download own certificate as PDF — authenticated, by certificateId
// GET /student/certificates/:id/download
exports.downloadCertificate = async (req, res) => {
  try {
    const cert = await Certificate.findOne({
      certificateId: req.params.id,
      userId: req.user.userId,
    });
    if (!cert) {
      return res.status(404).json({ message: 'Certificate not found' });
    }

    const baseUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/verify`;
    await certificateService.streamCertificatePdf(cert, res, baseUrl);
  } catch (error) {
    if (!res.headersSent) {
      res.status(500).json({ message: error.message });
    }
  }
};
