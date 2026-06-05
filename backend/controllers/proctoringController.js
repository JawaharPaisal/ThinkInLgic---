const Assessment = require('../models/Assessment');
const ProctoringSession = require('../models/ProctoringSession');

const buildSessionId = () => `PROC-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

const getClientIp = (req) => {
  const forwarded = req.headers['x-forwarded-for'];
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || '';
};

const upsertFlag = (flags, type) => {
  const existing = flags.find((flag) => flag.type === type);
  if (existing) {
    existing.count += 1;
    existing.lastAt = new Date();
  } else {
    flags.push({ type, count: 1, lastAt: new Date() });
  }
};

const computeRiskScore = (flags = []) => {
  const weights = {
    tab_hidden: 2,
    window_blur: 1,
    fullscreen_exit: 2,
    copy: 3,
    paste: 3
  };
  return flags.reduce((sum, flag) => {
    const weight = weights[flag.type] || 1;
    return sum + weight * (flag.count || 0);
  }, 0);
};

const enrichSession = (session) => {
  const data = session.toObject();
  const riskScore = computeRiskScore(data.flags || []);
  let severity = 'low';
  if (riskScore >= 8) severity = 'high';
  else if (riskScore >= 4) severity = 'medium';
  return { ...data, riskScore, severity };
};

exports.startSession = async (req, res) => {
  try {
    const { assessmentId, topicId } = req.body;
    if (!assessmentId) {
      return res.status(400).json({ message: 'assessmentId is required' });
    }

    const assessment = await Assessment.findOne({ assessmentId: assessmentId.toUpperCase() });
    if (!assessment) {
      return res.status(404).json({ message: 'Assessment not found' });
    }

    const existingSession = await ProctoringSession.findOne({
      userId: req.user.userId,
      assessmentId: assessment.assessmentId,
      status: 'active'
    });

    if (existingSession) {
      return res.json({ session: existingSession });
    }

    const session = await ProctoringSession.create({
      sessionId: buildSessionId(),
      userId: req.user.userId,
      assessmentId: assessment.assessmentId,
      courseId: assessment.courseId,
      topicId: topicId ? topicId.toUpperCase() : undefined,
      lastHeartbeatAt: new Date(),
      userAgent: req.headers['user-agent'],
      ipAddress: getClientIp(req)
    });

    res.status(201).json({ session });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.heartbeat = async (req, res) => {
  try {
    const { sessionId } = req.body;
    if (!sessionId) {
      return res.status(400).json({ message: 'sessionId is required' });
    }

    const session = await ProctoringSession.findOneAndUpdate(
      { sessionId, userId: req.user.userId, status: 'active' },
      { lastHeartbeatAt: new Date() },
      { new: true }
    );

    if (!session) {
      return res.status(404).json({ message: 'Active session not found' });
    }

    res.json({ session });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.logEvent = async (req, res) => {
  try {
    const { sessionId, type, detail } = req.body;
    if (!sessionId || !type) {
      return res.status(400).json({ message: 'sessionId and type are required' });
    }

    const session = await ProctoringSession.findOne({
      sessionId,
      userId: req.user.userId
    });

    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    session.events.push({ type, detail });
    if (['tab_hidden', 'window_blur', 'fullscreen_exit', 'copy', 'paste'].includes(type)) {
      upsertFlag(session.flags, type);
      session.status = session.status === 'ended' ? 'ended' : 'flagged';
    }
    await session.save();

    res.json({ session });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.endSession = async (req, res) => {
  try {
    const { sessionId } = req.body;
    if (!sessionId) {
      return res.status(400).json({ message: 'sessionId is required' });
    }

    const session = await ProctoringSession.findOne({
      sessionId,
      userId: req.user.userId
    });

    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    session.status = session.status === 'flagged' ? 'flagged' : 'ended';
    session.endedAt = new Date();
    const durationMs = session.endedAt - session.startedAt;
    session.durationSeconds = Math.max(0, Math.floor(durationMs / 1000));
    await session.save();

    res.json({ session });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getSessions = async (req, res) => {
  try {
    const { assessmentId, courseId, status, userId, organizationId } = req.query;
    const query = {};
    if (assessmentId) query.assessmentId = assessmentId.toUpperCase();
    if (courseId) query.courseId = courseId.toUpperCase();
    if (status) query.status = status;
    if (userId) query.userId = userId;

    let courseFilter = null;
    if (organizationId) {
      const Course = require('../models/Course');
      const courses = await Course.find({ organizationId: organizationId.toUpperCase() }).select('courseId');
      courseFilter = courses.map((course) => course.courseId);
      query.courseId = { $in: courseFilter };
    }

    const sessions = await ProctoringSession.find(query).sort({ startedAt: -1 });
    res.json({ sessions: sessions.map(enrichSession) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getSessionDetail = async (req, res) => {
  try {
    const { id } = req.params;
    const session = await ProctoringSession.findOne({ sessionId: id });
    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }
    res.json({ session: enrichSession(session) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
