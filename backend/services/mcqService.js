const Assessment = require('../models/Assessment');
const AssessmentAttempt = require('../models/AssessmentAttempt');
const TopicProgress = require('../models/TopicProgress');

/**
 * Evaluate MCQ assessment and calculate topic-wise scores
 * @param {Object} assessment - Assessment document
 * @param {Array} userAnswers - User's answers [{questionId|questionIndex, selectedAnswer}]
 * @returns {Object} Evaluation result with topic-wise scores
 */
exports.evaluateAssessment = async (assessment, userAnswers) => {
  try {
    const questionMap = new Map();
    assessment.questions.forEach((question, index) => {
      const questionId = question.questionId || `Q${assessment.assessmentId}-${index + 1}`;
      questionMap.set(questionId, { question, index });
    });
    assessment.questionPools?.forEach((pool) => {
      pool.questions?.forEach((question, index) => {
        const questionId = question.questionId || `Q${pool.poolId || assessment.assessmentId}-${index + 1}`;
        questionMap.set(questionId, { question, index });
      });
    });

    const topicWiseStats = new Map();
    let totalScore = 0;
    let totalPoints = 0;
    
    // Process each question
    const negativeMarking = assessment.negativeMarking || 0;
    userAnswers.forEach((userAnswer) => {
      const resolvedQuestionId = userAnswer.questionId
        || (typeof userAnswer.questionIndex === 'number'
          ? `Q${assessment.assessmentId}-${userAnswer.questionIndex + 1}`
          : null);
      const mapped = resolvedQuestionId ? questionMap.get(resolvedQuestionId) : null;
      if (!mapped) {
        return;
      }
      const { question } = mapped;
      const selected = userAnswer?.selectedAnswer;
      const hasAnswer = selected !== null && selected !== undefined;
      const isCorrect = hasAnswer && Number(selected) === Number(question.correctAnswer);
      let points = 0;
      if (isCorrect) {
        points = question.points;
      } else if (hasAnswer && question.partialCredits && question.partialCredits.has(String(selected))) {
        const partial = Number(question.partialCredits.get(String(selected))) || 0;
        points = question.points * Math.max(0, Math.min(1, partial));
      } else if (hasAnswer) {
        points = -(question.points * negativeMarking);
      }
      
      totalScore += points;
      totalPoints += question.points;
      
      // Track topic-wise statistics
      const topicId = question.topicId;
      if (!topicWiseStats.has(topicId)) {
        topicWiseStats.set(topicId, {
          correct: 0,
          total: 0,
          pointsEarned: 0,
          totalPoints: 0
        });
      }
      
      const stats = topicWiseStats.get(topicId);
      stats.total += 1;
      stats.totalPoints += question.points;
      if (isCorrect) {
        stats.correct += 1;
        stats.pointsEarned += question.points;
      } else if (hasAnswer) {
        if (question.partialCredits && question.partialCredits.has(String(selected))) {
          const partial = Number(question.partialCredits.get(String(selected))) || 0;
          stats.pointsEarned += question.points * Math.max(0, Math.min(1, partial));
        } else {
          stats.pointsEarned -= question.points * negativeMarking;
        }
      }
    });
    
    // Calculate topic-wise scores (normalized to 0-1)
    const topicWiseScore = {};
    topicWiseStats.forEach((stats, topicId) => {
      const clampedPoints = Math.max(0, stats.pointsEarned);
      topicWiseScore[topicId] = stats.totalPoints > 0
        ? clampedPoints / stats.totalPoints
        : 0;
    });
    
    // Calculate overall score (normalized to 0-1)
    const clampedTotalScore = Math.max(0, totalScore);
    const overallScore = totalPoints > 0 ? clampedTotalScore / totalPoints : 0;
    
    // Calculate percentage
    const percentage = overallScore * 100;
    
    // Build evaluated answers array
    const evaluatedAnswers = userAnswers.map((userAnswer) => {
      const resolvedQuestionId = userAnswer.questionId
        || (typeof userAnswer.questionIndex === 'number'
          ? `Q${assessment.assessmentId}-${userAnswer.questionIndex + 1}`
          : null);
      const mapped = resolvedQuestionId ? questionMap.get(resolvedQuestionId) : null;
      if (!mapped) {
        return null;
      }
      const { question, index } = mapped;
      const selected = userAnswer?.selectedAnswer;
      const hasAnswer = selected !== null && selected !== undefined;
      const isCorrect = hasAnswer && Number(selected) === Number(question.correctAnswer);
      let points = 0;
      if (isCorrect) {
        points = question.points;
      } else if (hasAnswer && question.partialCredits && question.partialCredits.has(String(selected))) {
        const partial = Number(question.partialCredits.get(String(selected))) || 0;
        points = question.points * Math.max(0, Math.min(1, partial));
      } else if (hasAnswer) {
        points = -(question.points * negativeMarking);
      }
      return {
        questionId: resolvedQuestionId,
        questionIndex: index,
        selectedAnswer: hasAnswer ? Number(selected) : -1,
        isCorrect,
        points,
        topicId: question.topicId
      };
    }).filter(Boolean);
    
    return {
      topicWiseScore,
      overallScore,
      score: clampedTotalScore,
      totalPoints,
      percentage,
      evaluatedAnswers,
      topicStats: Object.fromEntries(topicWiseStats)
    };
  } catch (error) {
    throw new Error(`Assessment evaluation failed: ${error.message}`);
  }
};

/**
 * Submit assessment and update topic progress
 * @param {String} userId - User ID
 * @param {String} assessmentId - Assessment ID
 * @param {Array} answers - User's answers
 * @returns {Object} Assessment attempt result
 */
exports.submitAssessment = async (userId, assessmentId, answers) => {
  try {
    // Get assessment
    const assessment = await Assessment.findOne({ assessmentId });
    if (!assessment) {
      throw new Error('Assessment not found');
    }
    
    // Evaluate assessment
    const evaluation = await exports.evaluateAssessment(assessment, answers);
    
    // Create assessment attempt
    const attemptCount = await AssessmentAttempt.countDocuments({
      assessmentId: assessment.assessmentId,
      userId
    });
    const attemptPenaltyPercent = assessment.attemptPenaltyPercent || 0;
    const penaltyPoints = attemptPenaltyPercent > 0
      ? (evaluation.totalPoints * (attemptPenaltyPercent / 100) * attemptCount)
      : 0;
    const penalizedScore = Math.max(0, evaluation.score - penaltyPoints);
    const penalizedOverallScore = evaluation.totalPoints > 0
      ? penalizedScore / evaluation.totalPoints
      : 0;
    const penalizedPercentage = penalizedOverallScore * 100;

    const attempt = await AssessmentAttempt.create({
      assessmentId: assessment.assessmentId,
      userId,
      courseId: assessment.courseId,
      topicWiseScore: evaluation.topicWiseScore,
      overallScore: penalizedOverallScore,
      answers: evaluation.evaluatedAnswers,
      score: penalizedScore,
      totalPoints: evaluation.totalPoints,
      percentage: penalizedPercentage,
      penaltyPoints,
      attemptNumber: attemptCount + 1,
      completedAt: new Date()
    });
    
    // Update topic progress for each topic covered
    const topicProgressUpdates = [];
    for (const [topicId, score] of Object.entries(evaluation.topicWiseScore)) {
      const progress = await updateTopicProgressFromMCQ(userId, topicId, assessment.courseId, score);
      topicProgressUpdates.push({ topicId, score, progress });
    }
    
    return {
      attempt,
      evaluation: {
        overallScore: penalizedOverallScore,
        percentage: penalizedPercentage,
        topicWiseScore: evaluation.topicWiseScore,
        penaltyPoints
      },
      topicProgressUpdates
    };
  } catch (error) {
    throw new Error(`Assessment submission failed: ${error.message}`);
  }
};

/**
 * Update topic progress based on MCQ score
 * @param {String} userId - User ID
 * @param {String} topicId - Topic ID
 * @param {String} courseId - Course ID
 * @param {Number} mcqScore - MCQ score (0 to 1)
 * @returns {Object} Updated topic progress
 */
async function updateTopicProgressFromMCQ(userId, topicId, courseId, mcqScore) {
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
    const CodingProblem = require('../models/CodingProblem');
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
  
  const previousScore = progress.currentScore || 0;

  // Update MCQ score
  progress.mcqScore = mcqScore;

  // Recalculate current score
  progress.currentScore = calculateTopicScore(progress);

  await progress.save();

  try {
    const rlService = require('./rlService');
    await rlService.updateReward(
      userId,
      topicId,
      courseId,
      previousScore,
      progress.currentScore,
      progress.completed
    );
  } catch (error) {
    console.error('Error logging MCQ reward:', error.message);
  }
  
  return progress;
}

/**
 * Calculate topic score based on MCQ and coding problem performance
 * @param {Object} progress - Topic progress document
 * @returns {Number} Current score (0 to 1)
 */
function calculateTopicScore(progress) {
  const mcqWeight = 0.4;
  const easyWeight = 0.2;
  const mediumWeight = 0.2;
  const hardWeight = 0.2;
  
  const easyScore = progress.totalEasyProblems > 0
    ? progress.easyProblemsSolved / progress.totalEasyProblems
    : 0;
  
  const mediumScore = progress.totalMediumProblems > 0
    ? progress.mediumProblemsSolved / progress.totalMediumProblems
    : 0;
  
  const hardScore = progress.totalHardProblems > 0
    ? progress.hardProblemsSolved / progress.totalHardProblems
    : 0;
  
  const score = (
    progress.mcqScore * mcqWeight +
    easyScore * easyWeight +
    mediumScore * mediumWeight +
    hardScore * hardWeight
  );
  
  return Math.min(1, Math.max(0, score)); // Clamp between 0 and 1
}

module.exports.calculateTopicScore = calculateTopicScore;

