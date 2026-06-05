const mongoose = require('mongoose');
const Course = require('../models/Course');
const Topic = require('../models/Topic');
const TopicDependency = require('../models/TopicDependency');
const Assessment = require('../models/Assessment');
const CodingProblem = require('../models/CodingProblem');
const Lesson = require('../models/Lesson');
const LearningPathTemplate = require('../models/LearningPathTemplate');
const Group = require('../models/Group');
const User = require('../models/User');
const TopicProgress = require('../models/TopicProgress');
const AssessmentAttempt = require('../models/AssessmentAttempt');
const ProblemAttempt = require('../models/ProblemAttempt');
const LearningPath = require('../models/LearningPath');
const RLRecommendation = require('../models/RLRecommendation');
const PlacementAnalytics = require('../models/PlacementAnalytics');
const adaptivePathService = require('../services/adaptivePathService');
const Certificate = require('../models/Certificate');
const CertificateTemplate = require('../models/CertificateTemplate');
const Organization = require('../models/Organization');
const ActivityLog = require('../models/ActivityLog');
const AdminConfig = require('../models/AdminConfig');
const Notification = require('../models/Notification');
const PlaybookTemplate = require('../models/PlaybookTemplate');
const notificationService = require('../services/notificationService');
const NotificationDeliveryLog = require('../models/NotificationDeliveryLog');
const PlaybookRunLog = require('../models/PlaybookRunLog');

const getOrganizationCourseIds = async (organizationId) => {
  if (!organizationId) {
    return null;
  }
  const courses = await Course.find({ organizationId: organizationId.toUpperCase() })
    .select('courseId');
  return courses.map((course) => course.courseId);
};

const logAdminAction = async (req, action, resourceType, resourceId, metadata, organizationId) => {
  try {
    await ActivityLog.create({
      userId: req.user.userId || req.user._id.toString(),
      action,
      resourceType,
      resourceId,
      metadata: metadata || {},
      organizationId: organizationId || req.user.organizationId,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    });
  } catch (error) {
    console.error('Audit log error:', error.message);
  }
};

// Course Management
exports.createCourse = async (req, res) => {
  try {
    const { courseId, courseName, description, difficultyLevels, organizationId } = req.body;

    const course = await Course.create({
      courseId: courseId.toUpperCase(),
      courseName,
      description,
      difficultyLevels: difficultyLevels || ['easy', 'medium', 'hard'],
      organizationId: organizationId ? organizationId.toUpperCase() : undefined,
      status: 'active'
    });

    await logAdminAction(req, 'COURSE_CREATED', 'course', course.courseId, {
      courseName: course.courseName
    }, course.organizationId);

    res.status(201).json({ message: 'Course created successfully', course });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Course ID already exists' });
    }
    res.status(500).json({ message: error.message });
  }
};

exports.getCourses = async (req, res) => {
  try {
    const { status, organizationId } = req.query;
    const query = {};
    if (status) {
      query.status = status;
    }
    if (organizationId) {
      query.organizationId = organizationId.toUpperCase();
    }
    const courses = await Course.find(query).sort({ createdAt: -1 });
    res.json({ courses });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getCourse = async (req, res) => {
  try {
    const course = await Course.findOne({ courseId: req.params.id });
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }
    res.json({ course });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateCourse = async (req, res) => {
  try {
    const updatePayload = { ...req.body, updatedAt: new Date() };
    if (updatePayload.organizationId) {
      updatePayload.organizationId = updatePayload.organizationId.toUpperCase();
    }
    const course = await Course.findOneAndUpdate(
      { courseId: req.params.id },
      updatePayload,
      { new: true, runValidators: true }
    );
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }
    await logAdminAction(req, 'COURSE_UPDATED', 'course', course.courseId, {
      updates: Object.keys(updatePayload)
    }, course.organizationId);
    res.json({ message: 'Course updated successfully', course });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Topic Management
exports.createTopic = async (req, res) => {
  try {
    const { topicId, topicName, courseId, description, levels, mandatory, order } = req.body;

    const topic = await Topic.create({
      topicId: topicId.toUpperCase(),
      topicName,
      courseId: courseId.toUpperCase(),
      description,
      levels: levels || {
        easy: { problemCount: 0 },
        medium: { problemCount: 0 },
        hard: { problemCount: 0 }
      },
      mandatory: mandatory !== undefined ? mandatory : true,
      order: order || 0,
      isActive: true
    });

    // Add topic to course
    await Course.findOneAndUpdate(
      { courseId: courseId.toUpperCase() },
      { $addToSet: { topics: topic.topicId } }
    );

    await logAdminAction(req, 'TOPIC_CREATED', 'topic', topic.topicId, {
      topicName: topic.topicName,
      courseId: topic.courseId
    });

    res.status(201).json({ message: 'Topic created successfully', topic });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Topic ID already exists' });
    }
    res.status(500).json({ message: error.message });
  }
};

exports.getTopics = async (req, res) => {
  try {
    const { courseId } = req.query;
    const query = { isActive: true };
    if (courseId) {
      query.courseId = courseId.toUpperCase();
    }

    const topics = await Topic.find(query).sort('order');
    res.json({ topics });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getTopic = async (req, res) => {
  try {
    const topic = await Topic.findOne({ topicId: req.params.id });
    if (!topic) {
      return res.status(404).json({ message: 'Topic not found' });
    }
    res.json({ topic });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateTopic = async (req, res) => {
  try {
    const topic = await Topic.findOneAndUpdate(
      { topicId: req.params.id },
      { ...req.body, updatedAt: new Date() },
      { new: true, runValidators: true }
    );
    if (!topic) {
      return res.status(404).json({ message: 'Topic not found' });
    }
    await logAdminAction(req, 'TOPIC_UPDATED', 'topic', topic.topicId, {
      updates: Object.keys(req.body)
    });
    res.json({ message: 'Topic updated successfully', topic });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Lesson Management
exports.createLesson = async (req, res) => {
  try {
    const { lessonId, topicId, title, content, contentType, order, isActive } = req.body;
    const topic = await Topic.findOne({ topicId: topicId.toUpperCase() });
    if (!topic) {
      return res.status(404).json({ message: 'Topic not found' });
    }

    const lesson = await Lesson.create({
      lessonId: lessonId.toUpperCase(),
      topicId: topicId.toUpperCase(),
      title,
      content,
      contentType: contentType || 'markdown',
      order: order || 0,
      isActive: isActive !== undefined ? isActive : true
    });

    await logAdminAction(req, 'LESSON_CREATED', 'lesson', lesson.lessonId, {
      topicId: lesson.topicId,
      title: lesson.title
    });

    res.status(201).json({ message: 'Lesson created successfully', lesson });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Lesson ID already exists' });
    }
    res.status(500).json({ message: error.message });
  }
};

exports.getLessons = async (req, res) => {
  try {
    const { topicId, isActive } = req.query;
    const query = {};
    if (topicId) {
      query.topicId = topicId.toUpperCase();
    }
    if (isActive !== undefined) {
      query.isActive = isActive === 'true';
    }
    const lessons = await Lesson.find(query).sort({ order: 1 });
    res.json({ lessons });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateLesson = async (req, res) => {
  try {
    const updatePayload = { ...req.body, updatedAt: new Date() };
    if (updatePayload.topicId) {
      updatePayload.topicId = updatePayload.topicId.toUpperCase();
    }
    const lesson = await Lesson.findOneAndUpdate(
      { lessonId: req.params.id },
      updatePayload,
      { new: true, runValidators: true }
    );
    if (!lesson) {
      return res.status(404).json({ message: 'Lesson not found' });
    }
    await logAdminAction(req, 'LESSON_UPDATED', 'lesson', lesson.lessonId, {
      updates: Object.keys(updatePayload)
    });
    res.json({ message: 'Lesson updated successfully', lesson });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Learning Path Template Management
exports.createLearningPathTemplate = async (req, res) => {
  try {
    const { templateId, courseId, name, description, path, rules, isActive } = req.body;
    if (!templateId || !courseId || !name) {
      return res.status(400).json({ message: 'templateId, courseId, and name are required' });
    }

    const template = await LearningPathTemplate.create({
      templateId: templateId.toUpperCase(),
      courseId: courseId.toUpperCase(),
      name,
      description,
      path: (path || []).map((item) => ({
        topicId: item.topicId.toUpperCase(),
        order: item.order || 0
      })),
      rules: {
        masteryScoreThreshold: rules?.masteryScoreThreshold ?? 0.8,
        requireHardCompletion: rules?.requireHardCompletion ?? true
      },
      isActive: isActive !== undefined ? isActive : true
    });

    await logAdminAction(req, 'LEARNING_PATH_TEMPLATE_CREATED', 'learning_path_template', template.templateId, {
      courseId: template.courseId,
      name: template.name
    });

    res.status(201).json({ message: 'Learning path template created', template });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Template ID already exists' });
    }
    res.status(500).json({ message: error.message });
  }
};

exports.getLearningPathTemplates = async (req, res) => {
  try {
    const { courseId, isActive } = req.query;
    const query = {};
    if (courseId) {
      query.courseId = courseId.toUpperCase();
    }
    if (isActive !== undefined) {
      query.isActive = isActive === 'true';
    }

    const templates = await LearningPathTemplate.find(query).sort({ createdAt: -1 });
    res.json({ templates });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateLearningPathTemplate = async (req, res) => {
  try {
    const updatePayload = { ...req.body, updatedAt: new Date() };
    if (updatePayload.courseId) {
      updatePayload.courseId = updatePayload.courseId.toUpperCase();
    }
    if (updatePayload.path) {
      updatePayload.path = updatePayload.path.map((item) => ({
        topicId: item.topicId.toUpperCase(),
        order: item.order || 0
      }));
    }
    const template = await LearningPathTemplate.findOneAndUpdate(
      { templateId: req.params.id },
      updatePayload,
      { new: true, runValidators: true }
    );

    if (!template) {
      return res.status(404).json({ message: 'Learning path template not found' });
    }

    await logAdminAction(req, 'LEARNING_PATH_TEMPLATE_UPDATED', 'learning_path_template', template.templateId, {
      updates: Object.keys(updatePayload)
    });

    res.json({ message: 'Learning path template updated', template });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Topic Dependencies
exports.createTopicDependency = async (req, res) => {
  try {
    const { topicId, dependsOn, dependencyType } = req.body;

    const dependency = await TopicDependency.findOneAndUpdate(
      { topicId: topicId.toUpperCase() },
      {
        topicId: topicId.toUpperCase(),
        dependsOn: dependsOn.map(id => id.toUpperCase()),
        dependencyType: dependencyType || 'mandatory'
      },
      { upsert: true, new: true }
    );

    res.status(201).json({ message: 'Topic dependency created successfully', dependency });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getTopicDependencies = async (req, res) => {
  try {
    const { topicId } = req.query;
    const query = topicId ? { topicId: topicId.toUpperCase() } : {};
    const dependencies = await TopicDependency.find(query);
    res.json({ dependencies });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateTopicDependency = async (req, res) => {
  try {
    const { dependsOn, dependencyType } = req.body;
    const dependency = await TopicDependency.findOneAndUpdate(
      { topicId: req.params.topicId.toUpperCase() },
      {
        dependsOn: dependsOn.map(id => id.toUpperCase()),
        dependencyType: dependencyType || 'mandatory'
      },
      { new: true, upsert: true }
    );
    res.json({ message: 'Topic dependency updated successfully', dependency });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Assessment Management
exports.createAssessment = async (req, res) => {
  try {
    const {
      assessmentId,
      courseId,
      type,
      name,
      description,
      topicsCovered,
      questions,
      questionsPerTopic,
      durationMinutes,
      isInitialAssessment,
      randomizeQuestions,
      shuffleOptions,
      useQuestionPool,
      poolSize,
      questionPools,
      maxAttempts,
      cooldownMinutes,
      attemptPenaltyPercent,
      negativeMarking
    } = req.body;

    const assessment = await Assessment.create({
      assessmentId: assessmentId.toUpperCase(),
      courseId: courseId.toUpperCase(),
      type: type || 'MCQ',
      name,
      description,
      topicsCovered: topicsCovered.map(id => id.toUpperCase()),
      questions: questions || [],
      questionsPerTopic: questionsPerTopic || 5,
      durationMinutes: durationMinutes || 60,
      isInitialAssessment: isInitialAssessment || false,
      randomizeQuestions: !!randomizeQuestions,
      shuffleOptions: !!shuffleOptions,
      useQuestionPool: !!useQuestionPool,
      poolSize: poolSize ? Number(poolSize) : 0,
      questionPools: questionPools || [],
      maxAttempts: maxAttempts ? Number(maxAttempts) : 1,
      cooldownMinutes: cooldownMinutes ? Number(cooldownMinutes) : 0,
      attemptPenaltyPercent: attemptPenaltyPercent ? Number(attemptPenaltyPercent) : 0,
      negativeMarking: negativeMarking ? Number(negativeMarking) : 0,
      isActive: true
    });

    await logAdminAction(req, 'ASSESSMENT_CREATED', 'assessment', assessment.assessmentId, {
      courseId: assessment.courseId,
      name: assessment.name
    });

    res.status(201).json({ message: 'Assessment created successfully', assessment });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Assessment ID already exists' });
    }
    res.status(500).json({ message: error.message });
  }
};

exports.getAssessments = async (req, res) => {
  try {
    const { courseId, type } = req.query;
    const query = { isActive: true };
    if (courseId) query.courseId = courseId.toUpperCase();
    if (type) query.type = type;

    const assessments = await Assessment.find(query).sort({ createdAt: -1 });
    res.json({ assessments });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getAssessment = async (req, res) => {
  try {
    const assessment = await Assessment.findOne({ assessmentId: req.params.id });
    if (!assessment) {
      return res.status(404).json({ message: 'Assessment not found' });
    }
    res.json({ assessment });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateAssessment = async (req, res) => {
  try {
    const updatePayload = { ...req.body, updatedAt: new Date() };
    if (updatePayload.useQuestionPool !== undefined) {
      updatePayload.useQuestionPool = !!updatePayload.useQuestionPool;
    }
    if (updatePayload.poolSize !== undefined) {
      updatePayload.poolSize = Number(updatePayload.poolSize) || 0;
    }
    if (updatePayload.cooldownMinutes !== undefined) {
      updatePayload.cooldownMinutes = Number(updatePayload.cooldownMinutes) || 0;
    }
    if (updatePayload.attemptPenaltyPercent !== undefined) {
      updatePayload.attemptPenaltyPercent = Number(updatePayload.attemptPenaltyPercent) || 0;
    }
    if (updatePayload.maxAttempts) {
      updatePayload.maxAttempts = Number(updatePayload.maxAttempts);
    }
    if (updatePayload.negativeMarking) {
      updatePayload.negativeMarking = Number(updatePayload.negativeMarking);
    }
    const assessment = await Assessment.findOneAndUpdate(
      { assessmentId: req.params.id },
      updatePayload,
      { new: true, runValidators: true }
    );
    if (!assessment) {
      return res.status(404).json({ message: 'Assessment not found' });
    }
    await logAdminAction(req, 'ASSESSMENT_UPDATED', 'assessment', assessment.assessmentId, {
      updates: Object.keys(updatePayload)
    });
    res.json({ message: 'Assessment updated successfully', assessment });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Coding Problem Management
exports.createCodingProblem = async (req, res) => {
  try {
    const {
      problemId,
      courseId,
      topicId,
      title,
      description,
      difficulty,
      language,
      testCases,
      starterCode,
      solution,
      points,
      timeLimit,
      memoryLimit
    } = req.body;

    const problem = await CodingProblem.create({
      problemId: problemId.toUpperCase(),
      courseId: courseId.toUpperCase(),
      topicId: topicId.toUpperCase(),
      title,
      description,
      difficulty,
      language: language || 'C',
      testCases: testCases || [],
      starterCode: starterCode || '',
      solution: solution || '',
      points: points || 10,
      timeLimit: timeLimit || 5,
      memoryLimit: memoryLimit || 256,
      isActive: true
    });

    // Add problem to topic
    await Topic.findOneAndUpdate(
      { topicId: topicId.toUpperCase() },
      { $push: { codingProblemIds: problem._id } }
    );

    // Update topic levels count
    const levelField = `levels.${difficulty}.problemCount`;
    await Topic.findOneAndUpdate(
      { topicId: topicId.toUpperCase() },
      { $inc: { [levelField]: 1 } }
    );

    // Update topic progress counts for all users enrolled in this course
    const updateField = `total${difficulty.charAt(0).toUpperCase() + difficulty.slice(1)}Problems`;
    await TopicProgress.updateMany(
      { topicId: topicId.toUpperCase() },
      { $inc: { [updateField]: 1 } }
    );

    await logAdminAction(req, 'CODING_PROBLEM_CREATED', 'coding_problem', problem.problemId, {
      topicId: problem.topicId,
      courseId: problem.courseId
    });

    res.status(201).json({ message: 'Coding problem created successfully', problem });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Problem ID already exists' });
    }
    res.status(500).json({ message: error.message });
  }
};

exports.getCodingProblems = async (req, res) => {
  try {
    const { topicId, difficulty, courseId } = req.query;
    const query = { isActive: true };
    if (topicId) query.topicId = topicId.toUpperCase();
    if (difficulty) query.difficulty = difficulty;
    if (courseId) query.courseId = courseId.toUpperCase();

    const problems = await CodingProblem.find(query).sort({ createdAt: -1 });
    res.json({ problems });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getCodingProblem = async (req, res) => {
  try {
    const problem = await CodingProblem.findOne({ problemId: req.params.id });
    if (!problem) {
      return res.status(404).json({ message: 'Coding problem not found' });
    }
    res.json({ problem });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateCodingProblem = async (req, res) => {
  try {
    const problem = await CodingProblem.findOneAndUpdate(
      { problemId: req.params.id },
      { ...req.body, updatedAt: new Date() },
      { new: true, runValidators: true }
    );
    if (!problem) {
      return res.status(404).json({ message: 'Coding problem not found' });
    }
    await logAdminAction(req, 'CODING_PROBLEM_UPDATED', 'coding_problem', problem.problemId, {
      updates: Object.keys(req.body)
    });
    res.json({ message: 'Coding problem updated successfully', problem });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Group Management
exports.createGroup = async (req, res) => {
  try {
    const { groupId, groupName, description, assignedCourse, students, mentorId } = req.body;

    const group = await Group.create({
      groupId,
      groupName,
      description,
      assignedCourse: assignedCourse.toUpperCase(),
      students: students || [],
      mentorId,
      createdBy: req.user.userId || req.user._id.toString()
    });

    // Update students' groups and courses
    if (students && students.length > 0) {
      await User.updateMany(
        { userId: { $in: students } },
        {
          $addToSet: { groups: group.groupId, enrolledCourses: assignedCourse.toUpperCase() }
        }
      );
    }

    await logAdminAction(req, 'ADMIN_CREATED', 'system', group.groupId, {
      groupName: group.groupName,
      assignedCourse: group.assignedCourse
    });

    res.status(201).json({ message: 'Group created successfully', group });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Group ID already exists' });
    }
    res.status(500).json({ message: error.message });
  }
};

exports.getGroups = async (req, res) => {
  try {
    const { assignedCourse } = req.query;
    const query = assignedCourse ? { assignedCourse: assignedCourse.toUpperCase() } : {};
    const groups = await Group.find(query).sort({ createdAt: -1 });
    res.json({ groups });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getGroup = async (req, res) => {
  try {
    const group = await Group.findOne({ groupId: req.params.id });
    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }
    res.json({ group });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateGroup = async (req, res) => {
  try {
    const group = await Group.findOneAndUpdate(
      { groupId: req.params.id },
      { ...req.body, updatedAt: new Date() },
      { new: true, runValidators: true }
    );
    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }
    await logAdminAction(req, 'ADMIN_UPDATED', 'system', group.groupId, {
      updates: Object.keys(req.body)
    });
    res.json({ message: 'Group updated successfully', group });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.assignStudents = async (req, res) => {
  try {
    const { students } = req.body;
    const group = await Group.findOne({ groupId: req.params.id });
    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }

    // Remove old students from group
    await User.updateMany(
      { userId: { $in: group.students } },
      { $pull: { groups: group.groupId } }
    );

    // Update group
    group.students = students || [];
    await group.save();

    // Add new students to group and course
    if (students && students.length > 0) {
      await User.updateMany(
        { userId: { $in: students } },
        {
          $addToSet: {
            groups: group.groupId,
            enrolledCourses: group.assignedCourse
          }
        }
      );
    }

    await logAdminAction(req, 'ADMIN_UPDATED', 'system', group.groupId, {
      studentsAssigned: group.students.length
    });

    res.json({ message: 'Students assigned successfully', group });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Student Management
exports.getStudents = async (req, res) => {
  try {
    const { courseId, groupId, role, organizationId } = req.query;
    const query = { role: 'student', status: 'active' };
    if (courseId) {
      query.enrolledCourses = courseId.toUpperCase();
    }
    if (groupId) {
      query.groups = groupId;
    }
    if (organizationId) {
      query.organizationId = organizationId.toUpperCase();
    }

    const students = await User.find(query)
      .select('-passwordHash')
      .sort({ createdAt: -1 });
    res.json({ students });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getStudent = async (req, res) => {
  try {
    const { id } = req.params;
    const query = mongoose.Types.ObjectId.isValid(id) && id.length === 24
      ? { $or: [{ userId: id }, { _id: id }] }
      : { userId: id };

    const student = await User.findOne(query)
      .select('-passwordHash');
    if (!student || student.role !== 'student') {
      return res.status(404).json({ message: 'Student not found' });
    }
    res.json({ student });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.assignCourseToStudent = async (req, res) => {
  try {
    const { courseId } = req.body;
    const { id } = req.params;

    // Construct query to find student by either userId or _id
    const query = mongoose.Types.ObjectId.isValid(id) && id.length === 24
      ? { $or: [{ userId: id }, { _id: id }] }
      : { userId: id };

    const student = await User.findOne(query);
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    // Update using the same query ensures we hit the correct document
    await User.findOneAndUpdate(
      query,
      { $addToSet: { enrolledCourses: courseId.toUpperCase() } }
    );

    await logAdminAction(req, 'ADMIN_UPDATED', 'user', student.userId, {
      assignedCourse: courseId.toUpperCase()
    }, student.organizationId);

    res.json({ message: 'Course assigned successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Mentor Management
exports.getMentors = async (req, res) => {
  try {
    const { status, organizationId } = req.query;
    const query = { role: 'mentor' };
    if (status) {
      query.status = status;
    }
    if (organizationId) {
      query.organizationId = organizationId.toUpperCase();
    }

    const mentors = await User.find(query)
      .select('-passwordHash')
      .sort({ createdAt: -1 });
    res.json({ mentors });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.createMentor = async (req, res) => {
  try {
    const { name, email, password, college, department, year, organizationId } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required' });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const mentor = await User.create({
      name,
      email,
      passwordHash: password,
      role: 'mentor',
      college,
      department,
      year,
      organizationId: organizationId ? organizationId.toUpperCase() : undefined,
      authProvider: 'local',
      status: 'active'
    });

    await logAdminAction(req, 'ADMIN_CREATED', 'user', mentor.userId, {
      role: 'mentor'
    }, mentor.organizationId);

    res.status(201).json({
      message: 'Mentor created successfully',
      mentor: {
        userId: mentor.userId,
        name: mentor.name,
        email: mentor.email,
        role: mentor.role,
        college: mentor.college,
        department: mentor.department,
        year: mentor.year,
        status: mentor.status
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateMentor = async (req, res) => {
  try {
    const { id } = req.params;
    const updateFields = { ...req.body, updatedAt: new Date() };

    const query = mongoose.Types.ObjectId.isValid(id) && id.length === 24
      ? { $or: [{ userId: id }, { _id: id }] }
      : { userId: id };

    const mentor = await User.findOneAndUpdate(
      { ...query, role: 'mentor' },
      updateFields,
      { new: true, runValidators: true }
    ).select('-passwordHash');

    if (!mentor) {
      return res.status(404).json({ message: 'Mentor not found' });
    }

    await logAdminAction(req, 'ADMIN_UPDATED', 'user', mentor.userId, {
      updates: Object.keys(updateFields)
    }, mentor.organizationId);

    res.json({ message: 'Mentor updated successfully', mentor });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Organization Management
exports.createOrganization = async (req, res) => {
  try {
    const {
      organizationId,
      name,
      description,
      domains,
      status,
      logoUrl,
      primaryColor,
      secondaryColor,
      customDomain,
      oidcEnabled,
      oidcIssuerUrl,
      oidcClientId,
      oidcClientSecret,
      oidcScopes
    } = req.body;
    if (!organizationId || !name) {
      return res.status(400).json({ message: 'organizationId and name are required' });
    }

    const organization = await Organization.create({
      organizationId: organizationId.toUpperCase(),
      name,
      description,
      logoUrl,
      primaryColor,
      secondaryColor,
      customDomain: customDomain ? customDomain.toLowerCase() : undefined,
      oidcEnabled: !!oidcEnabled,
      oidcIssuerUrl,
      oidcClientId,
      oidcClientSecret,
      oidcScopes: Array.isArray(oidcScopes) ? oidcScopes : (oidcScopes ? String(oidcScopes).split(/[\s,]+/) : []),
      domains: domains || [],
      status: status || 'active'
    });

    await logAdminAction(req, 'ORGANIZATION_CREATED', 'organization', organization.organizationId, {
      name: organization.name
    }, organization.organizationId);

    res.status(201).json({ message: 'Organization created successfully', organization });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Organization ID already exists' });
    }
    res.status(500).json({ message: error.message });
  }
};

exports.getOrganizations = async (req, res) => {
  try {
    const { status } = req.query;
    const query = status ? { status } : {};
    const organizations = await Organization.find(query).sort({ createdAt: -1 });
    res.json({ organizations });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateOrganization = async (req, res) => {
  try {
    const updatePayload = {
      ...req.body,
      updatedAt: new Date()
    };
    if (updatePayload.customDomain) {
      updatePayload.customDomain = updatePayload.customDomain.toLowerCase();
    }
    if (updatePayload.oidcEnabled !== undefined) {
      updatePayload.oidcEnabled = !!updatePayload.oidcEnabled;
    }
    if (updatePayload.oidcScopes && !Array.isArray(updatePayload.oidcScopes)) {
      updatePayload.oidcScopes = String(updatePayload.oidcScopes).split(/[\s,]+/).filter(Boolean);
    }
    const organization = await Organization.findOneAndUpdate(
      { organizationId: req.params.id },
      updatePayload,
      { new: true, runValidators: true }
    );
    if (!organization) {
      return res.status(404).json({ message: 'Organization not found' });
    }
    await logAdminAction(req, 'ORGANIZATION_UPDATED', 'organization', organization.organizationId, {
      updates: Object.keys(req.body)
    }, organization.organizationId);
    res.json({ message: 'Organization updated successfully', organization });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Analytics
exports.getOverview = async (req, res) => {
  try {
    const { organizationId } = req.query;
    const courseIds = await getOrganizationCourseIds(organizationId);

    const studentQuery = { role: 'student', status: 'active' };
    if (organizationId) {
      studentQuery.organizationId = organizationId.toUpperCase();
    }

    const courseQuery = { status: 'active' };
    if (organizationId) {
      courseQuery.organizationId = organizationId.toUpperCase();
    }

    const totalStudents = await User.countDocuments(studentQuery);
    const totalCourses = await Course.countDocuments(courseQuery);

    let totalTopics;
    let totalProblems;
    if (courseIds && courseIds.length) {
      totalTopics = await Topic.countDocuments({ courseId: { $in: courseIds }, isActive: true });
      totalProblems = await CodingProblem.countDocuments({ courseId: { $in: courseIds }, isActive: true });
    } else {
      totalTopics = await Topic.countDocuments({ isActive: true });
      totalProblems = await CodingProblem.countDocuments({ isActive: true });
    }

    res.json({
      overview: {
        totalStudents,
        totalCourses,
        totalTopics,
        totalProblems
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getAdaptiveAnalytics = async (req, res) => {
  try {
    const { courseId, organizationId, limit } = req.query;
    const userQuery = { role: 'student', status: 'active' };
    if (organizationId) {
      userQuery.organizationId = organizationId.toUpperCase();
    }
    if (courseId) {
      userQuery.enrolledCourses = courseId.toUpperCase();
    }

    const students = await User.find(userQuery).select('userId');
    const userIds = students.map((student) => student.userId);

    if (userIds.length === 0) {
      return res.json({
        overview: {
          totalStudents: 0,
          activePaths: 0,
          recommendations: 0,
          avgConfidence: 0
        },
        weakAreas: [],
        recommendations: []
      });
    }

    const recQuery = { userId: { $in: userIds } };
    if (courseId) {
      recQuery.courseId = courseId.toUpperCase();
    }

    const recLimit = Math.min(Number(limit) || 50, 200);

    const [recommendations, pathsCount, analytics] = await Promise.all([
      RLRecommendation.find(recQuery)
        .sort({ createdAt: -1 })
        .limit(recLimit),
      LearningPath.countDocuments({
        userId: { $in: userIds },
        ...(courseId ? { courseId: courseId.toUpperCase() } : {})
      }),
      PlacementAnalytics.find({
        userId: { $in: userIds },
        ...(courseId ? { courseId: courseId.toUpperCase() } : {})
      }).select('weakAreas')
    ]);

    const avgConfidence = recommendations.length
      ? recommendations.reduce((sum, rec) => sum + (rec.confidence || 0), 0) / recommendations.length
      : 0;

    const weakAreaCounts = new Map();
    analytics.forEach((entry) => {
      (entry.weakAreas || []).forEach((topicId) => {
        weakAreaCounts.set(topicId, (weakAreaCounts.get(topicId) || 0) + 1);
      });
    });

    const weakAreas = Array.from(weakAreaCounts.entries())
      .map(([topicId, count]) => ({ topicId, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    res.json({
      overview: {
        totalStudents: userIds.length,
        activePaths: pathsCount,
        recommendations: recommendations.length,
        avgConfidence
      },
      weakAreas,
      recommendations
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getAdaptiveStudentDetail = async (req, res) => {
  try {
    const { userId } = req.params;
    const { courseId } = req.query;
    const student = await User.findOne({ userId, role: 'student' }).select('userId name email enrolledCourses');
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    const resolvedCourseId = courseId || student.enrolledCourses?.[0];
    if (!resolvedCourseId) {
      return res.status(404).json({ message: 'Student has no course assigned' });
    }

    const adaptivePath = await adaptivePathService.generateAdaptivePath(student.userId, resolvedCourseId);
    if (!adaptivePath) {
      return res.status(404).json({ message: 'No learning path template found' });
    }

    res.json({
      student: {
        userId: student.userId,
        name: student.name,
        email: student.email,
        courseId: resolvedCourseId
      },
      adaptivePath
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Audit Logs + Retention
exports.getAuditLogs = async (req, res) => {
  try {
    const {
      userId,
      action,
      resourceType,
      resourceId,
      organizationId,
      from,
      to,
      page = 1,
      limit = 50
    } = req.query;

    const query = {};
    if (userId) {
      query.userId = userId;
    }
    if (action) {
      query.action = action;
    }
    if (resourceType) {
      query.resourceType = resourceType;
    }
    if (resourceId) {
      query.resourceId = resourceId;
    }
    if (organizationId) {
      query.organizationId = organizationId.toUpperCase();
    }
    if (from || to) {
      query.timestamp = {};
      if (from) {
        query.timestamp.$gte = new Date(from);
      }
      if (to) {
        query.timestamp.$lte = new Date(to);
      }
    }

    const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 200);
    const safePage = Math.max(Number(page) || 1, 1);

    const [logs, total] = await Promise.all([
      ActivityLog.find(query)
        .sort({ timestamp: -1 })
        .skip((safePage - 1) * safeLimit)
        .limit(safeLimit),
      ActivityLog.countDocuments(query)
    ]);

    res.json({
      logs,
      pagination: {
        page: safePage,
        limit: safeLimit,
        total
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.exportAuditLogsCsv = async (req, res) => {
  try {
    const {
      userId,
      action,
      resourceType,
      resourceId,
      organizationId,
      from,
      to
    } = req.query;

    const query = {};
    if (userId) {
      query.userId = userId;
    }
    if (action) {
      query.action = action;
    }
    if (resourceType) {
      query.resourceType = resourceType;
    }
    if (resourceId) {
      query.resourceId = resourceId;
    }
    if (organizationId) {
      query.organizationId = organizationId.toUpperCase();
    }
    if (from || to) {
      query.timestamp = {};
      if (from) {
        query.timestamp.$gte = new Date(from);
      }
      if (to) {
        query.timestamp.$lte = new Date(to);
      }
    }

    const logs = await ActivityLog.find(query).sort({ timestamp: -1 });
    const header = [
      'timestamp',
      'userId',
      'organizationId',
      'action',
      'resourceType',
      'resourceId',
      'ipAddress',
      'userAgent',
      'metadata'
    ];

    const escapeCsv = (value) => {
      if (value === null || value === undefined) {
        return '';
      }
      const stringValue = String(value);
      if (/[",\n]/.test(stringValue)) {
        return `"${stringValue.replace(/"/g, '""')}"`;
      }
      return stringValue;
    };

    const rows = logs.map((log) => [
      log.timestamp?.toISOString(),
      log.userId,
      log.organizationId || '',
      log.action,
      log.resourceType,
      log.resourceId || '',
      log.ipAddress || '',
      log.userAgent || '',
      log.metadata ? JSON.stringify(Object.fromEntries(log.metadata)) : ''
    ]);

    const csv = [header, ...rows]
      .map((row) => row.map(escapeCsv).join(','))
      .join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="audit-logs.csv"');
    res.send(csv);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getSystemSettings = async (req, res) => {
  try {
    const config = await AdminConfig.findOne({ configType: 'SYSTEM_SETTINGS' });
    res.json({
      settings: config?.value || { activityLogRetentionDays: 180 }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateSystemSettings = async (req, res) => {
  try {
    const { activityLogRetentionDays } = req.body;
    const settings = {
      activityLogRetentionDays: Math.max(1, Number(activityLogRetentionDays) || 180)
    };

    const config = await AdminConfig.findOneAndUpdate(
      { configType: 'SYSTEM_SETTINGS' },
      {
        configType: 'SYSTEM_SETTINGS',
        value: settings,
        updatedBy: req.user.userId || req.user._id.toString(),
        updatedAt: new Date()
      },
      { new: true, upsert: true }
    );

    await logAdminAction(req, 'ADMIN_UPDATED', 'system', 'SYSTEM_SETTINGS', {
      settings
    });

    res.json({ message: 'System settings updated', settings: config.value });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getPlacementModelConfig = async (req, res) => {
  try {
    const config = await AdminConfig.findOne({ configType: 'PLACEMENT_MODEL' });
    const defaults = {
      weights: {
        readiness: 0.4,
        mcq: 0.2,
        coding: 0.3,
        completion: 0.1
      },
      thresholds: {
        high: 0.75,
        medium: 0.5
      }
    };

    res.json({ model: config?.value || defaults });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updatePlacementModelConfig = async (req, res) => {
  try {
    const { weights, thresholds } = req.body || {};
    const defaults = {
      weights: {
        readiness: 0.4,
        mcq: 0.2,
        coding: 0.3,
        completion: 0.1
      },
      thresholds: {
        high: 0.75,
        medium: 0.5
      }
    };

    const safeNumber = (value, fallback) => {
      const numberValue = Number(value);
      if (Number.isNaN(numberValue)) {
        return fallback;
      }
      return Math.min(1, Math.max(0, numberValue));
    };

    const normalizedWeights = {
      readiness: safeNumber(weights?.readiness, defaults.weights.readiness),
      mcq: safeNumber(weights?.mcq, defaults.weights.mcq),
      coding: safeNumber(weights?.coding, defaults.weights.coding),
      completion: safeNumber(weights?.completion, defaults.weights.completion)
    };
    const totalWeight = Object.values(normalizedWeights).reduce((sum, value) => sum + value, 0);
    if (totalWeight === 0) {
      normalizedWeights.readiness = defaults.weights.readiness;
      normalizedWeights.mcq = defaults.weights.mcq;
      normalizedWeights.coding = defaults.weights.coding;
      normalizedWeights.completion = defaults.weights.completion;
    }
    const weightSum = Object.values(normalizedWeights).reduce((sum, value) => sum + value, 0) || 1;
    Object.keys(normalizedWeights).forEach((key) => {
      normalizedWeights[key] = Number((normalizedWeights[key] / weightSum).toFixed(4));
    });

    const normalizedThresholds = {
      high: safeNumber(thresholds?.high, defaults.thresholds.high),
      medium: safeNumber(thresholds?.medium, defaults.thresholds.medium)
    };
    if (normalizedThresholds.high < normalizedThresholds.medium) {
      normalizedThresholds.high = normalizedThresholds.medium;
    }

    const modelConfig = {
      weights: normalizedWeights,
      thresholds: normalizedThresholds
    };

    const config = await AdminConfig.findOneAndUpdate(
      { configType: 'PLACEMENT_MODEL' },
      {
        configType: 'PLACEMENT_MODEL',
        value: modelConfig,
        updatedBy: req.user.userId || req.user._id.toString(),
        updatedAt: new Date()
      },
      { new: true, upsert: true }
    );

    await logAdminAction(req, 'ADMIN_UPDATED', 'system', 'PLACEMENT_MODEL', {
      modelConfig
    });

    res.json({ message: 'Placement model updated', model: config.value });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.purgeAuditLogs = async (req, res) => {
  try {
    const config = await AdminConfig.findOne({ configType: 'SYSTEM_SETTINGS' });
    const retentionDays = Number(req.body?.activityLogRetentionDays)
      || Number(config?.value?.activityLogRetentionDays)
      || 180;
    const cutoff = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000);
    const result = await ActivityLog.deleteMany({ timestamp: { $lt: cutoff } });

    await logAdminAction(req, 'ADMIN_UPDATED', 'system', 'AUDIT_LOG_PURGE', {
      retentionDays,
      deletedCount: result.deletedCount || 0
    });

    res.json({
      message: 'Audit logs purged',
      retentionDays,
      deletedCount: result.deletedCount || 0
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getCohortAnalytics = async (req, res) => {
  try {
    const { courseId, organizationId } = req.query;
    const studentQuery = { role: 'student', status: 'active' };
    if (organizationId) {
      studentQuery.organizationId = organizationId.toUpperCase();
    }
    if (courseId) {
      studentQuery.enrolledCourses = courseId.toUpperCase();
    }

    const students = await User.find(studentQuery).select('userId');
    const userIds = students.map((student) => student.userId);

    if (userIds.length === 0) {
      return res.json({
        cohort: {
          totalStudents: 0,
          avgPlacementReadiness: 0,
          avgTopicsCompleted: 0,
          avgMcqAccuracy: 0,
          avgCodingAccuracy: 0
        }
      });
    }

    const match = { userId: { $in: userIds } };
    if (courseId) {
      match.courseId = courseId.toUpperCase();
    }

    const summary = await PlacementAnalytics.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          avgPlacementReadiness: { $avg: '$placementReadinessScore' },
          avgTopicsCompleted: { $avg: '$topicsCompleted' },
          avgMcqAccuracy: { $avg: '$mcqAccuracy' },
          avgCodingAccuracy: { $avg: '$codingAccuracy' }
        }
      }
    ]);

    res.json({
      cohort: {
        totalStudents: userIds.length,
        avgPlacementReadiness: summary[0]?.avgPlacementReadiness || 0,
        avgTopicsCompleted: summary[0]?.avgTopicsCompleted || 0,
        avgMcqAccuracy: summary[0]?.avgMcqAccuracy || 0,
        avgCodingAccuracy: summary[0]?.avgCodingAccuracy || 0
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getSkillGapAnalytics = async (req, res) => {
  try {
    const { courseId, organizationId } = req.query;
    let courseIds = null;
    if (organizationId) {
      courseIds = await getOrganizationCourseIds(organizationId);
      if (!courseIds || courseIds.length === 0) {
        return res.json({ topics: [] });
      }
    }
    const progressQuery = {};
    if (courseId) {
      progressQuery.courseId = courseId.toUpperCase();
    } else if (courseIds && courseIds.length) {
      progressQuery.courseId = { $in: courseIds };
    }

    const progress = await TopicProgress.find(progressQuery);
    const topicMap = new Map();
    progress.forEach((entry) => {
      const key = `${entry.courseId || 'UNKNOWN'}|${entry.topicId}`;
      const existing = topicMap.get(key) || {
        topicId: entry.topicId,
        courseId: entry.courseId,
        total: 0,
        completed: 0,
        totalScore: 0
      };
      existing.total += 1;
      if (entry.completed) {
        existing.completed += 1;
      }
      existing.totalScore += entry.currentScore || 0;
      topicMap.set(key, existing);
    });

    const topics = Array.from(topicMap.values()).map((item) => ({
      topicId: item.topicId,
      courseId: item.courseId,
      avgScore: item.total ? item.totalScore / item.total : 0,
      completionRate: item.total ? item.completed / item.total : 0,
      totalLearners: item.total
    }));

    topics.sort((a, b) => a.avgScore - b.avgScore);

    res.json({ topics });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getPlacementPredictions = async (req, res) => {
  try {
    const { courseId, organizationId, label } = req.query;
    const query = {};
    if (courseId) {
      query.courseId = courseId.toUpperCase();
    }
    if (label) {
      query.predictionLabel = label;
    }

    const usersQuery = { role: 'student', status: 'active' };
    if (organizationId) {
      usersQuery.organizationId = organizationId.toUpperCase();
    }

    const students = await User.find(usersQuery).select('userId name email');
    const studentIds = students.map((student) => student.userId);

    if (!studentIds.length) {
      return res.json({ predictions: [] });
    }

    query.userId = { $in: studentIds };

    const analytics = await PlacementAnalytics.find(query).sort({ predictionScore: -1 });
    const studentLookup = new Map();
    students.forEach((student) => studentLookup.set(student.userId, student));

    const predictions = analytics.map((entry) => ({
      userId: entry.userId,
      name: studentLookup.get(entry.userId)?.name || entry.userId,
      email: studentLookup.get(entry.userId)?.email || '',
      courseId: entry.courseId,
      predictionLabel: entry.predictionLabel,
      predictionScore: entry.predictionScore,
      placementReadinessScore: entry.placementReadinessScore
    }));

    res.json({ predictions });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Notifications
exports.createNotification = async (req, res) => {
  try {
    const {
      title,
      message,
      targetRole,
      organizationId,
      courseId,
      groupId,
      userId,
      channels
    } = req.body;

    if (!title || !message) {
      return res.status(400).json({ message: 'title and message are required' });
    }

    const notificationId = `NOTIF-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    const notification = await Notification.create({
      notificationId,
      title,
      message,
      targetRole: targetRole || 'student',
      organizationId: organizationId ? organizationId.toUpperCase() : undefined,
      courseId: courseId ? courseId.toUpperCase() : undefined,
      groupId,
      userId,
      channels: Array.isArray(channels) && channels.length ? channels : ['in_app'],
      createdBy: req.user.userId || req.user._id.toString()
    });

    await logAdminAction(req, 'NOTIFICATION_CREATED', 'notification', notification.notificationId, {
      targetRole: notification.targetRole
    }, notification.organizationId);

    await notificationService.dispatchNotification(notification);

    res.status(201).json({ message: 'Notification created', notification });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getNotifications = async (req, res) => {
  try {
    const { organizationId, targetRole, status } = req.query;
    const query = {};
    if (organizationId) {
      query.organizationId = organizationId.toUpperCase();
    }
    if (targetRole) {
      query.targetRole = targetRole;
    }
    if (status) {
      query.status = status;
    }

    const notifications = await Notification.find(query).sort({ createdAt: -1 });
    res.json({ notifications });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getNotificationDeliveryLogs = async (req, res) => {
  try {
    const {
      notificationId,
      userId,
      channel,
      status,
      organizationId,
      from,
      to,
      page = 1,
      limit = 50
    } = req.query;

    const query = {};
    if (notificationId) {
      query.notificationId = notificationId.toUpperCase();
    }
    if (userId) {
      query.userId = userId;
    }
    if (channel) {
      query.channel = channel;
    }
    if (status) {
      query.status = status;
    }
    if (from || to) {
      query.createdAt = {};
      if (from) {
        query.createdAt.$gte = new Date(from);
      }
      if (to) {
        query.createdAt.$lte = new Date(to);
      }
    }

    if (organizationId) {
      const notifications = await Notification.find({
        organizationId: organizationId.toUpperCase()
      }).select('notificationId');
      const ids = notifications.map((item) => item.notificationId);
      if (!ids.length) {
        return res.json({ logs: [], total: 0 });
      }
      query.notificationId = { $in: ids };
    }

    const numericLimit = Math.min(200, Math.max(1, Number(limit) || 50));
    const numericPage = Math.max(1, Number(page) || 1);

    const [logs, total] = await Promise.all([
      NotificationDeliveryLog.find(query)
        .sort({ createdAt: -1 })
        .skip((numericPage - 1) * numericLimit)
        .limit(numericLimit),
      NotificationDeliveryLog.countDocuments(query)
    ]);

    const notificationIds = [...new Set(logs.map((log) => log.notificationId))];
    const notifications = await Notification.find({ notificationId: { $in: notificationIds } })
      .select('notificationId title organizationId');
    const notificationLookup = new Map();
    notifications.forEach((item) => {
      notificationLookup.set(item.notificationId, item);
    });

    const enriched = logs.map((log) => {
      const notification = notificationLookup.get(log.notificationId);
      return {
        logId: log._id,
        notificationId: log.notificationId,
        notificationTitle: notification?.title || '',
        organizationId: notification?.organizationId || '',
        userId: log.userId || '',
        channel: log.channel,
        status: log.status,
        error: log.error || '',
        createdAt: log.createdAt
      };
    });

    res.json({ logs: enriched, total });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Playbooks
const buildPlaybookMatch = async (organizationId, courseId, rules) => {
  const match = {};
  if (organizationId) {
    const courseIds = await getOrganizationCourseIds(organizationId);
    if (!courseIds || !courseIds.length) {
      return null;
    }
    match.courseId = { $in: courseIds };
  }
  if (courseId) {
    match.courseId = courseId.toUpperCase();
  }

  const filters = rules || {};
  if (filters.minPlacementScore !== undefined) {
    match.predictionScore = { ...(match.predictionScore || {}), $gte: Number(filters.minPlacementScore) };
  }
  if (filters.maxPlacementScore !== undefined) {
    match.predictionScore = { ...(match.predictionScore || {}), $lte: Number(filters.maxPlacementScore) };
  }
  if (filters.minTopicsCompleted !== undefined) {
    match.topicsCompleted = { ...(match.topicsCompleted || {}), $gte: Number(filters.minTopicsCompleted) };
  }
  if (filters.minMcqAccuracy !== undefined) {
    match.mcqAccuracy = { ...(match.mcqAccuracy || {}), $gte: Number(filters.minMcqAccuracy) };
  }
  if (filters.minCodingAccuracy !== undefined) {
    match.codingAccuracy = { ...(match.codingAccuracy || {}), $gte: Number(filters.minCodingAccuracy) };
  }

  return match;
};

exports.createPlaybookTemplate = async (req, res) => {
  try {
    const { templateId, name, description, rules, notification, isActive } = req.body;
    if (!templateId || !name || !notification?.title || !notification?.message) {
      return res.status(400).json({ message: 'templateId, name, notification title and message are required' });
    }

    const playbook = await PlaybookTemplate.create({
      templateId: templateId.toUpperCase(),
      name,
      description,
      rules: rules || {},
      notification: {
        title: notification.title,
        message: notification.message,
        channels: notification.channels || ['in_app']
      },
      isActive: isActive !== undefined ? isActive : true
    });

    await logAdminAction(req, 'ADMIN_CREATED', 'system', playbook.templateId, {
      playbookName: playbook.name
    });

    res.status(201).json({ message: 'Playbook created', playbook });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Playbook ID already exists' });
    }
    res.status(500).json({ message: error.message });
  }
};

exports.getPlaybookTemplates = async (req, res) => {
  try {
    const { isActive } = req.query;
    const query = {};
    if (isActive !== undefined) {
      query.isActive = isActive === 'true';
    }
    const playbooks = await PlaybookTemplate.find(query).sort({ createdAt: -1 });
    res.json({ playbooks });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updatePlaybookTemplate = async (req, res) => {
  try {
    const playbook = await PlaybookTemplate.findOneAndUpdate(
      { templateId: req.params.id },
      { ...req.body, updatedAt: new Date() },
      { new: true, runValidators: true }
    );
    if (!playbook) {
      return res.status(404).json({ message: 'Playbook not found' });
    }
    await logAdminAction(req, 'ADMIN_UPDATED', 'system', playbook.templateId, {
      updates: Object.keys(req.body)
    });
    res.json({ message: 'Playbook updated', playbook });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.previewPlaybookTemplate = async (req, res) => {
  try {
    const { templateId } = req.params;
    const { organizationId, courseId, limit = 50 } = req.body || {};
    const playbook = await PlaybookTemplate.findOne({ templateId: templateId.toUpperCase(), isActive: true });
    if (!playbook) {
      return res.status(404).json({ message: 'Playbook not found' });
    }

    const match = await buildPlaybookMatch(organizationId, courseId, playbook.rules);
    if (!match) {
      return res.json({ count: 0, users: [] });
    }

    const analytics = await PlacementAnalytics.find(match).select('userId courseId predictionScore predictionLabel');
    const userIds = analytics.map((entry) => entry.userId);

    const numericLimit = Math.min(200, Math.max(1, Number(limit) || 50));
    const users = await User.find({ userId: { $in: userIds } })
      .select('userId name email')
      .limit(numericLimit);

    res.json({
      count: userIds.length,
      users: users.map((user) => ({
        userId: user.userId,
        name: user.name,
        email: user.email
      }))
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.runPlaybookTemplate = async (req, res) => {
  try {
    const { templateId } = req.params;
    const { organizationId, courseId } = req.body || {};
    const playbook = await PlaybookTemplate.findOne({ templateId: templateId.toUpperCase(), isActive: true });
    if (!playbook) {
      return res.status(404).json({ message: 'Playbook not found' });
    }

    const match = await buildPlaybookMatch(organizationId, courseId, playbook.rules);
    if (!match) {
      return res.json({ message: 'No students matched', notified: 0 });
    }

    const analytics = await PlacementAnalytics.find(match);
    const sampleUserIds = analytics.slice(0, 20).map((entry) => entry.userId);

    const notifications = [];
    const createdBy = req.user.userId || req.user._id.toString();

    const createNotifications = async (session = null) => {
      for (const entry of analytics) {
        const payload = {
          notificationId: `NOTIF-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          title: playbook.notification.title,
          message: playbook.notification.message,
          targetRole: 'student',
          organizationId: organizationId ? organizationId.toUpperCase() : undefined,
          courseId: entry.courseId,
          userId: entry.userId,
          channels: playbook.notification.channels || ['in_app'],
          createdBy
        };
        const [notification] = await Notification.create([payload], session ? { session } : undefined);
        notifications.push(notification);
      }
    };

    let notified = 0;
    try {
      const session = await mongoose.startSession();
      await session.withTransaction(async () => {
        await createNotifications(session);
      });
      session.endSession();
    } catch (error) {
      if (String(error?.message || '').includes('Transaction')) {
        await createNotifications();
      } else {
        throw error;
      }
    }

    for (const notification of notifications) {
      notified += 1;
      await notificationService.dispatchNotification(notification);
    }

    await PlaybookRunLog.create({
      templateId: playbook.templateId,
      templateName: playbook.name,
      organizationId: organizationId ? organizationId.toUpperCase() : undefined,
      courseId: courseId ? courseId.toUpperCase() : undefined,
      rules: playbook.rules || {},
      channels: playbook.notification?.channels || [],
      matchedCount: analytics.length,
      notifiedCount: notified,
      sampleUserIds,
      runBy: req.user.userId || req.user._id.toString()
    });

    await logAdminAction(req, 'PLAYBOOK_EXECUTED', 'system', playbook.templateId, {
      notified
    });

    res.json({ message: 'Playbook executed', notified });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getPlaybookRunLogs = async (req, res) => {
  try {
    const { templateId, organizationId, courseId, page = 1, limit = 50 } = req.query;
    const query = {};
    if (templateId) {
      query.templateId = templateId.toUpperCase();
    }
    if (organizationId) {
      query.organizationId = organizationId.toUpperCase();
    }
    if (courseId) {
      query.courseId = courseId.toUpperCase();
    }

    const numericLimit = Math.min(200, Math.max(1, Number(limit) || 50));
    const numericPage = Math.max(1, Number(page) || 1);

    const [runs, total] = await Promise.all([
      PlaybookRunLog.find(query)
        .sort({ createdAt: -1 })
        .skip((numericPage - 1) * numericLimit)
        .limit(numericLimit),
      PlaybookRunLog.countDocuments(query)
    ]);

    res.json({ runs, total });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getStudentAnalytics = async (req, res) => {
  try {
    const { courseId, organizationId } = req.query;
    const query = { role: 'student', status: 'active' };
    if (courseId) {
      query.enrolledCourses = courseId.toUpperCase();
    }
    if (organizationId) {
      query.organizationId = organizationId.toUpperCase();
    }

    const students = await User.find(query).select('-passwordHash');

    const analytics = await Promise.all(
      students.map(async (student) => {
        const progress = await TopicProgress.find({ userId: student.userId });
        const PlacementAnalytics = require('../models/PlacementAnalytics');
        const placement = await PlacementAnalytics.findOne({ userId: student.userId });

        return {
          student: {
            userId: student.userId,
            name: student.name,
            email: student.email
          },
          topicsCompleted: progress.filter(p => p.completed).length,
          totalTopics: progress.length,
          placementScore: placement?.placementReadinessScore || 0
        };
      })
    );

    res.json({ analytics });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getAssessmentAnalytics = async (req, res) => {
  try {
    const { courseId, organizationId } = req.query;
    const match = {};
    if (courseId) {
      match.courseId = courseId.toUpperCase();
    }
    if (organizationId) {
      const courseIds = await getOrganizationCourseIds(organizationId);
      match.courseId = { $in: courseIds || [] };
    }

    const summary = await AssessmentAttempt.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$assessmentId',
          courseId: { $first: '$courseId' },
          attempts: { $sum: 1 },
          avgScore: { $avg: '$percentage' },
          maxScore: { $max: '$percentage' },
          lastAttemptAt: { $max: '$completedAt' }
        }
      },
      { $sort: { lastAttemptAt: -1 } }
    ]);

    res.json({ summary });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getCodingAnalytics = async (req, res) => {
  try {
    const { courseId, topicId, organizationId } = req.query;
    const match = {};
    if (courseId) {
      match.courseId = courseId.toUpperCase();
    }
    if (topicId) {
      match.topicId = topicId.toUpperCase();
    }
    if (organizationId) {
      const courseIds = await getOrganizationCourseIds(organizationId);
      match.courseId = { $in: courseIds || [] };
    }

    const summary = await ProblemAttempt.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$problemId',
          topicId: { $first: '$topicId' },
          courseId: { $first: '$courseId' },
          attempts: { $sum: 1 },
          passCount: {
            $sum: {
              $cond: [{ $eq: ['$status', 'passed'] }, 1, 0]
            }
          },
          avgScore: { $avg: '$score' },
          lastAttemptAt: { $max: '$lastAttemptAt' }
        }
      },
      {
        $addFields: {
          passRate: {
            $cond: [
              { $eq: ['$attempts', 0] },
              0,
              { $multiply: [{ $divide: ['$passCount', '$attempts'] }, 100] }
            ]
          }
        }
      },
      { $sort: { lastAttemptAt: -1 } }
    ]);

    res.json({ summary });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Certificate Management
exports.createCertificateTemplate = async (req, res) => {
  try {
    const { templateId, name, issuerName, description, footerNote, isActive } = req.body;
    if (!templateId || !name || !issuerName) {
      return res.status(400).json({ message: 'templateId, name, and issuerName are required' });
    }

    const template = await CertificateTemplate.create({
      templateId: templateId.toUpperCase(),
      name,
      issuerName,
      description,
      footerNote,
      isActive: isActive !== undefined ? isActive : true
    });

    await logAdminAction(req, 'TEMPLATE_CREATED', 'certificate_template', template.templateId, {
      name: template.name
    });

    res.status(201).json({ message: 'Certificate template created', template });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Template ID already exists' });
    }
    res.status(500).json({ message: error.message });
  }
};

exports.getCertificateTemplates = async (req, res) => {
  try {
    const { isActive } = req.query;
    const query = {};
    if (isActive !== undefined) {
      query.isActive = isActive === 'true';
    }
    const templates = await CertificateTemplate.find(query).sort({ createdAt: -1 });
    res.json({ templates });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateCertificateTemplate = async (req, res) => {
  try {
    const template = await CertificateTemplate.findOneAndUpdate(
      { templateId: req.params.id },
      { ...req.body, updatedAt: new Date() },
      { new: true, runValidators: true }
    );
    if (!template) {
      return res.status(404).json({ message: 'Certificate template not found' });
    }
    await logAdminAction(req, 'TEMPLATE_UPDATED', 'certificate_template', template.templateId, {
      updates: Object.keys(req.body)
    });
    res.json({ message: 'Certificate template updated', template });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.createCertificate = async (req, res) => {
  try {
    const { userId, courseId, title, notes, templateId } = req.body;
    if (!userId || !courseId || !title) {
      return res.status(400).json({ message: 'userId, courseId, and title are required' });
    }

    const certificateId = `CERT-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const student = await User.findOne({ userId });
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }
    const template = templateId
      ? await CertificateTemplate.findOne({ templateId: templateId.toUpperCase(), isActive: true })
      : null;

    const certificate = await Certificate.create({
      certificateId,
      userId,
      courseId: courseId.toUpperCase(),
      title,
      notes,
      templateId: template?.templateId,
      recipientName: student.name,
      issuedBy: req.user.userId || req.user._id.toString(),
      issuerName: template?.issuerName || req.user.name || 'Administrator'
    });

    await logAdminAction(req, 'CERTIFICATE_ISSUED', 'certificate', certificate.certificateId, {
      userId: certificate.userId,
      courseId: certificate.courseId,
      templateId: certificate.templateId
    }, student.organizationId);

    res.status(201).json({ message: 'Certificate issued', certificate });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getCertificates = async (req, res) => {
  try {
    const { userId, courseId, status } = req.query;
    const query = {};
    if (userId) {
      query.userId = userId;
    }
    if (courseId) {
      query.courseId = courseId.toUpperCase();
    }
    if (status) {
      query.status = status;
    }

    const certificates = await Certificate.find(query).sort({ issuedAt: -1 });
    res.json({ certificates });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateCertificate = async (req, res) => {
  try {
    const { id } = req.params;
    const certificate = await Certificate.findOneAndUpdate(
      { certificateId: id },
      { ...req.body, updatedAt: new Date() },
      { new: true, runValidators: true }
    );

    if (!certificate) {
      return res.status(404).json({ message: 'Certificate not found' });
    }

    await logAdminAction(req, 'CERTIFICATE_UPDATED', 'certificate', certificate.certificateId, {
      updates: Object.keys(req.body),
      status: certificate.status
    });

    res.json({ message: 'Certificate updated', certificate });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
