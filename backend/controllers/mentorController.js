const Group = require('../models/Group');
const User = require('../models/User');
const Topic = require('../models/Topic');
const TopicProgress = require('../models/TopicProgress');
const Notification = require('../models/Notification');
const ActivityLog = require('../models/ActivityLog');

const buildGroupQuery = (req) => {
  if (req.user.role === 'admin') {
    return {};
  }
  return { mentorId: req.user.userId };
};

const summarizeProgress = (progressList) => {
  if (!progressList.length) {
    return {
      topicsCompleted: 0,
      totalTopics: 0,
      averageScore: 0
    };
  }

  const totalTopics = progressList.length;
  const topicsCompleted = progressList.filter((p) => p.completed).length;
  const totalScore = progressList.reduce((sum, p) => sum + (p.currentScore || 0), 0);
  const averageScore = totalTopics ? totalScore / totalTopics : 0;

  return {
    topicsCompleted,
    totalTopics,
    averageScore
  };
};

exports.getOverview = async (req, res) => {
  try {
    const groupQuery = buildGroupQuery(req);
    const groups = await Group.find(groupQuery);

    const studentIds = new Set();
    const courseIds = new Set();
    groups.forEach((group) => {
      group.students?.forEach((id) => studentIds.add(id));
      if (group.assignedCourse) {
        courseIds.add(group.assignedCourse);
      }
    });

    res.json({
      overview: {
        totalGroups: groups.length,
        totalStudents: studentIds.size,
        totalCourses: courseIds.size
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getGroups = async (req, res) => {
  try {
    const groupQuery = buildGroupQuery(req);
    const groups = await Group.find(groupQuery).sort({ createdAt: -1 });

    res.json({
      groups: groups.map((group) => ({
        ...group.toObject(),
        studentCount: group.students?.length || 0
      }))
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getGroupDetail = async (req, res) => {
  try {
    const { id } = req.params;
    const groupQuery = buildGroupQuery(req);

    const group = await Group.findOne({ groupId: id, ...groupQuery });
    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }

    const studentIds = group.students || [];
    const students = await User.find({ userId: { $in: studentIds } })
      .select('-passwordHash')
      .sort({ createdAt: -1 });

    const progress = await TopicProgress.find({
      userId: { $in: studentIds },
      courseId: group.assignedCourse
    });

    const progressMap = new Map();
    progress.forEach((entry) => {
      const existing = progressMap.get(entry.userId) || [];
      existing.push(entry);
      progressMap.set(entry.userId, existing);
    });

    const studentsWithProgress = students.map((student) => {
      const summary = summarizeProgress(progressMap.get(student.userId) || []);
      return {
        userId: student.userId,
        name: student.name,
        email: student.email,
        status: student.status,
        ...summary
      };
    });

    res.json({
      group: {
        ...group.toObject(),
        students: studentsWithProgress
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getStudentProgress = async (req, res) => {
  try {
    const { id } = req.params;
    const groupQuery = buildGroupQuery(req);

    const group = await Group.findOne({
      ...groupQuery,
      students: id
    });

    if (!group && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied for this student' });
    }

    const student = await User.findOne({ userId: id }).select('-passwordHash');
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    const courseId = group?.assignedCourse || student.enrolledCourses?.[0];
    if (!courseId) {
      return res.status(404).json({ message: 'No course assigned to student' });
    }

    const progress = await TopicProgress.find({ userId: id, courseId });
    const topics = await Topic.find({ topicId: { $in: progress.map((p) => p.topicId) } });

    const topicLookup = new Map();
    topics.forEach((topic) => topicLookup.set(topic.topicId, topic.topicName));

    const progressWithNames = progress.map((entry) => ({
      ...entry.toObject(),
      topicName: topicLookup.get(entry.topicId) || entry.topicId
    }));

    res.json({
      student: {
        userId: student.userId,
        name: student.name,
        email: student.email
      },
      courseId,
      progress: progressWithNames
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getNotifications = async (req, res) => {
  try {
    const groupQuery = buildGroupQuery(req);
    const groups = await Group.find(groupQuery);
    const groupIds = groups.map((group) => group.groupId);
    const courseIds = groups.map((group) => group.assignedCourse).filter(Boolean);

    const notifications = await Notification.find({
      status: 'active',
      targetRole: { $in: ['all', 'mentor'] },
      $and: [
        {
          $or: [
            { organizationId: { $exists: false } },
            { organizationId: null },
            { organizationId: req.user.organizationId }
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
            { userId: req.user.userId }
          ]
        }
      ]
    }).sort({ createdAt: -1 });

    const results = notifications.map((item) => ({
      ...item.toObject(),
      isRead: item.readBy?.some((entry) => entry.userId === req.user.userId) || false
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
