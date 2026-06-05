const CodingProblem = require('../models/CodingProblem');
const ProblemAttempt = require('../models/ProblemAttempt');
const TopicProgress = require('../models/TopicProgress');
const RLRewardLog = require('../models/RLRewardLog');
const AdminConfig = require('../models/AdminConfig');
const { runTestCase } = require('./dockerRunner');

/**
 * Evaluate coding problem solution
 * @param {Object} problem - Coding problem document
 * @param {String} code - User's code
 * @param {String} language - Programming language
 * @returns {Object} Evaluation result
 */
exports.evaluateCodingProblem = async (problem, code, language) => {
  try {
    // In production, this would call a code execution service
    // For now, we'll simulate evaluation
    
    let testCasesPassed = 0;
    let status = 'pending';
    const results = [];
    
    // Simulate test case execution
    for (let i = 0; i < problem.testCases.length; i++) {
      const testCase = problem.testCases[i];
      
      const result = await runTestCase({
        language,
        code,
        input: testCase.input,
        timeLimitSeconds: problem.timeLimit,
        memoryLimitMb: problem.memoryLimit
      });
      const expectedOutput = String(testCase.output || '').replace(/\r\n/g, '\n').trim();
      const outTrim = String(result.stdout || '').replace(/\r\n/g, '\n').trim();
      const errTrim = String(result.stderr || '').replace(/\r\n/g, '\n').trim();
      // Show stderr when stdout is empty (e.g. TypeError on print) so learners see the real error
      const actualOutput = outTrim || errTrim || '';
      const passed = result.status === 'ok' && outTrim === expectedOutput;

      results.push({
        testCaseIndex: i,
        passed,
        input: testCase.input,
        expectedOutput: testCase.output,
        actualOutput,
        stdout: outTrim,
        stderr: errTrim,
        status: result.status,
        isHidden: testCase.isHidden
      });
      
      if (passed) {
        testCasesPassed++;
      }
    }
    
    // Determine status
    if (testCasesPassed === problem.testCases.length) {
      status = 'accepted';
    } else if (results.some((r) => r.status === 'timeout')) {
      status = 'time_limit_exceeded';
    } else if (results.some((r) => r.status === 'error')) {
      status = 'runtime_error';
    } else {
      status = 'wrong_answer';
    }
    
    // Calculate score
    const score = status === 'accepted' ? problem.points : 0;
    
    // Calculate execution time (simulated)
    const executionTime = Math.floor(Math.random() * 1000); // In milliseconds
    
    return {
      status,
      testCasesPassed,
      totalTestCases: problem.testCases.length,
      score,
      executionTime,
      results
    };
  } catch (error) {
    return {
      status: 'runtime_error',
      testCasesPassed: 0,
      totalTestCases: problem.testCases.length,
      score: 0,
      executionTime: 0,
      error: error.message
    };
  }
};

/**
 * Simulate test case execution (replace with actual code execution service)
 * @param {String} code - User's code
 * @param {Object} testCase - Test case
 * @param {String} language - Programming language
 * @returns {Boolean} Whether test case passed
 */
// Execution handled via Docker sandbox in dockerRunner.

/**
 * Persist latest code + evaluation to ProblemAttempt (used by Evaluate and Submit).
 * Once status is "passed" (all tests accepted), it stays passed so learners can re-run without losing "solved".
 */
exports.persistCodingAttempt = async (userId, problem, code, language, evaluation) => {
  let attempt = await ProblemAttempt.findOne({
    userId,
    problemId: problem.problemId,
  });

  const wasSolved = attempt?.status === 'passed';
  const isNowSolved = evaluation.status === 'accepted';
  const lang = language || problem.language || 'Python';

  if (attempt) {
    attempt.attempts += 1;
    attempt.code = code;
    attempt.language = lang;
    attempt.status = (isNowSolved || wasSolved) ? 'passed' : 'failed';
    attempt.testCasesPassed = evaluation.testCasesPassed;
    attempt.totalTestCases = problem.testCases.length;
    attempt.score = evaluation.score;
    attempt.executionTime = evaluation.executionTime;
    attempt.lastAttemptAt = new Date();

    if (isNowSolved && !wasSolved) {
      attempt.scoreContribution = problem.points / 100;
    }

    await attempt.save();
  } else {
    attempt = await ProblemAttempt.create({
      userId,
      problemId: problem.problemId,
      topicId: problem.topicId,
      courseId: problem.courseId,
      attempts: 1,
      status: isNowSolved ? 'passed' : 'failed',
      code,
      language: lang,
      testCasesPassed: evaluation.testCasesPassed,
      totalTestCases: problem.testCases.length,
      score: evaluation.score,
      executionTime: evaluation.executionTime,
      scoreContribution: isNowSolved ? problem.points / 100 : 0,
      firstAttemptAt: new Date(),
      lastAttemptAt: new Date(),
    });
  }

  if (isNowSolved && !wasSolved) {
    await updateTopicProgressFromCoding(userId, problem.topicId, problem.courseId, problem.difficulty);
    await logCodingReward(userId, problem.topicId, problem.courseId, problem.difficulty);
  }

  return {
    attempt,
    evaluation: {
      status: evaluation.status,
      testCasesPassed: evaluation.testCasesPassed,
      totalTestCases: evaluation.totalTestCases,
      score: evaluation.score,
    },
  };
};

/**
 * Submit coding problem and update topic progress
 * @param {String} userId - User ID
 * @param {String} problemId - Problem ID
 * @param {String} code - User's code
 * @param {String} language - Programming language
 * @returns {Object} Problem attempt result
 */
exports.submitCodingProblem = async (userId, problemId, code, language) => {
  try {
    const problem = await CodingProblem.findOne({ problemId });
    if (!problem) {
      throw new Error('Coding problem not found');
    }

    const evaluation = await exports.evaluateCodingProblem(problem, code, language);
    const { attempt, evaluation: evalSummary } = await exports.persistCodingAttempt(
      userId,
      problem,
      code,
      language,
      evaluation
    );

    return {
      attempt,
      evaluation: evalSummary,
    };
  } catch (error) {
    throw new Error(`Coding problem submission failed: ${error.message}`);
  }
};

/**
 * Update topic progress based on coding problem completion
 * @param {String} userId - User ID
 * @param {String} topicId - Topic ID
 * @param {String} courseId - Course ID
 * @param {String} difficulty - Problem difficulty (easy/medium/hard)
 * @returns {Object} Updated topic progress
 */
async function updateTopicProgressFromCoding(userId, topicId, courseId, difficulty) {
  const Topic = require('../models/Topic');
  const topic = await Topic.findOne({ topicId: topicId.toUpperCase() });
  if (!topic) {
    throw new Error('Topic not found');
  }
  
  let progress = await TopicProgress.findOne({ 
    userId, 
    topicId: topicId.toUpperCase() 
  });
  
  if (!progress) {
    // Initialize progress
    const problems = await CodingProblem.find({ 
      topicId: topicId.toUpperCase(), 
      isActive: true 
    });
    
    const easyCount = problems.filter(p => p.difficulty === 'easy').length;
    const mediumCount = problems.filter(p => p.difficulty === 'medium').length;
    const hardCount = problems.filter(p => p.difficulty === 'hard').length;
    
    progress = await TopicProgress.create({
      userId,
      topicId: topicId.toUpperCase(),
      courseId: courseId.toUpperCase(),
      totalEasyProblems: easyCount,
      totalMediumProblems: mediumCount,
      totalHardProblems: hardCount,
      hardProblemsTotal: hardCount,
      mcqScore: 0,
      currentScore: 0,
      completed: false
    });
  }
  
  // Update problem count for the solved difficulty
  const field = `${difficulty}ProblemsSolved`;
  const currentCount = progress[field] || 0;
  const totalField = `total${difficulty.charAt(0).toUpperCase() + difficulty.slice(1)}Problems`;
  const total = progress[totalField] || 0;
  
  // Only increment if not already at max
  if (currentCount < total) {
    progress[field] = currentCount + 1;
  }
  
  // Update level completion flags
  if (difficulty === 'easy' && progress.easyProblemsSolved >= progress.totalEasyProblems) {
    progress.levelsCompleted.easy = true;
  }
  if (difficulty === 'medium' && progress.mediumProblemsSolved >= progress.totalMediumProblems) {
    progress.levelsCompleted.medium = true;
  }
  if (difficulty === 'hard' && progress.hardProblemsSolved >= progress.totalHardProblems) {
    progress.levelsCompleted.hard = true;
  }
  
  // Recalculate current score
  const mcqService = require('./mcqService');
  progress.currentScore = mcqService.calculateTopicScore(progress);
  
  // Check if topic is completed (ALL hard problems must be solved)
  const wasCompleted = progress.completed;
  if (progress.hardProblemsSolved >= progress.hardProblemsTotal && progress.hardProblemsTotal > 0) {
    progress.completed = true;
    if (!progress.completedAt) {
      progress.completedAt = new Date();
    }
  }
  
  await progress.save();
  
  // Log completion reward if just completed
  if (progress.completed && !wasCompleted) {
    await logTopicCompletionReward(userId, topicId, courseId, progress.currentScore);
  }
  
  return progress;
}

/**
 * Log reward for coding problem completion
 * @param {String} userId - User ID
 * @param {String} topicId - Topic ID
 * @param {String} courseId - Course ID
 * @param {String} difficulty - Problem difficulty
 */
async function logCodingReward(userId, topicId, courseId, difficulty) {
  try {
    const rlService = require('./rlService');
    const progress = await TopicProgress.findOne({ userId, topicId: topicId.toUpperCase() });
    if (!progress) return;
    
    const previousScore = Math.max(0, progress.currentScore - 0.05); // Small improvement
    
    // Update RL engine with reward
    await rlService.updateReward(userId, topicId, courseId, previousScore, progress.currentScore, false);
  } catch (error) {
    console.error('Error logging coding reward:', error);
  }
}

/**
 * Log reward for topic completion
 * @param {String} userId - User ID
 * @param {String} topicId - Topic ID
 * @param {String} courseId - Course ID
 * @param {Number} finalScore - Final topic score
 */
async function logTopicCompletionReward(userId, topicId, courseId, finalScore) {
  try {
    const rlService = require('./rlService');
    const progress = await TopicProgress.findOne({ userId, topicId: topicId.toUpperCase() });
    const previousScore = progress ? Math.max(0, finalScore - 0.1) : 0;
    
    // Update RL engine with completion reward
    await rlService.updateReward(userId, topicId, courseId, previousScore, finalScore, true);
  } catch (error) {
    console.error('Error logging completion reward:', error);
  }
}

/**
 * Get difficulty based on topic score thresholds
 * @param {Number} topicScore - Current topic score (0 to 1)
 * @returns {String} Recommended difficulty level
 */
exports.getRecommendedDifficulty = async (topicScore) => {
  try {
    const config = await AdminConfig.findOne({ configType: 'DIFFICULTY_THRESHOLDS' });
    
    if (!config || !config.difficultyThresholds) {
      // Default thresholds
      if (topicScore >= 0.8) return 'hard';
      if (topicScore >= 0.6) return 'medium';
      return 'easy';
    }
    
    const thresholds = config.difficultyThresholds;
    
    if (topicScore >= thresholds.hard.minScore) {
      return 'hard';
    } else if (topicScore >= thresholds.medium.minScore) {
      return 'medium';
    } else {
      return 'easy';
    }
  } catch (error) {
    // Default to easy on error
    return 'easy';
  }
};

/**
 * Check if user should skip easy problems based on score
 * @param {String} userId - User ID
 * @param {String} topicId - Topic ID
 * @returns {Boolean} Whether to skip easy problems
 */
exports.shouldSkipEasyProblems = async (userId, topicId) => {
  try {
    const progress = await TopicProgress.findOne({ 
      userId, 
      topicId: topicId.toUpperCase() 
    });
    
    if (!progress) return false;
    
    // High scorers (score >= 0.9) can skip easy problems
    return progress.currentScore >= 0.9;
  } catch (error) {
    return false;
  }
};

/**
 * Check if user must complete all levels (low scorer)
 * @param {String} userId - User ID
 * @param {String} topicId - Topic ID
 * @returns {Boolean} Whether user must complete all levels
 */
exports.mustCompleteAllLevels = async (userId, topicId) => {
  try {
    const progress = await TopicProgress.findOne({ 
      userId, 
      topicId: topicId.toUpperCase() 
    });
    
    if (!progress) return true; // New users must complete all
    
    // Low scorers (score < 0.5) must complete all levels
    return progress.currentScore < 0.5;
  } catch (error) {
    return true;
  }
};

module.exports.updateTopicProgressFromCoding = updateTopicProgressFromCoding;

