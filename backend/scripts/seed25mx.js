const mongoose = require('mongoose');
require('dotenv').config();

const User = require('../models/User');
const Organization = require('../models/Organization');
const Course = require('../models/Course');
const Group = require('../models/Group');
const Topic = require('../models/Topic');
const Lesson = require('../models/Lesson');
const Assessment = require('../models/Assessment');
const CodingProblem = require('../models/CodingProblem');
const TopicProgress = require('../models/TopicProgress');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/thinkinlogic';

const ORGANIZATION_ID = '25MX';
const COURSE_IDS = ['JAVA', 'C'];
const SAMPLE_STUDENT_ROLLS = ['25MX101', '25MX210', '25MX301'];

const COURSE_DEFS = [
  {
    courseId: 'JAVA',
    courseName: 'Java Programming',
    description: 'Core Java programming fundamentals.',
    language: 'Java'
  },
  {
    courseId: 'C',
    courseName: 'C Programming',
    description: 'C programming fundamentals and systems basics.',
    language: 'C'
  }
];

const TOPIC_DEFS = [
  { courseId: 'JAVA', topicId: 'JAVA_BASICS', topicName: 'Java Basics', order: 1, description: 'Syntax, variables, and data types.' },
  { courseId: 'JAVA', topicId: 'JAVA_CONTROL_FLOW', topicName: 'Control Flow', order: 2, description: 'Conditionals and loops.' },
  { courseId: 'JAVA', topicId: 'JAVA_OOP', topicName: 'Object-Oriented Programming', order: 3, description: 'Classes, objects, and inheritance.' },
  { courseId: 'JAVA', topicId: 'JAVA_COLLECTIONS', topicName: 'Collections', order: 4, description: 'Lists, sets, and maps.' },
  { courseId: 'JAVA', topicId: 'JAVA_EXCEPTIONS', topicName: 'Exceptions', order: 5, description: 'Exception handling and best practices.' },
  { courseId: 'JAVA', topicId: 'JAVA_MULTITHREADING', topicName: 'Multithreading', order: 6, description: 'Threads and concurrency basics.' },
  { courseId: 'C', topicId: 'C_BASICS', topicName: 'C Basics', order: 1, description: 'Syntax, variables, and data types.' },
  { courseId: 'C', topicId: 'C_CONTROL_FLOW', topicName: 'Control Flow', order: 2, description: 'Conditionals and loops.' },
  { courseId: 'C', topicId: 'C_ARRAYS', topicName: 'Arrays', order: 3, description: 'Array creation and iteration.' },
  { courseId: 'C', topicId: 'C_POINTERS', topicName: 'Pointers', order: 4, description: 'Pointers and memory basics.' },
  { courseId: 'C', topicId: 'C_STRUCTS', topicName: 'Structures', order: 5, description: 'Structs for grouping data.' },
  { courseId: 'C', topicId: 'C_FILE_IO', topicName: 'File I/O', order: 6, description: 'Reading and writing files.' }
];

const students = [
  { rollNo: '25MX101', name: 'BALAJI K' },
  { rollNo: '25MX102', name: 'BALASUBRAMANIAM S' },
  { rollNo: '25MX103', name: 'BARATHVIKRAMAN S K' },
  { rollNo: '25MX104', name: 'DEEPIKAA B S' },
  { rollNo: '25MX105', name: 'DIVYA R' },
  { rollNo: '25MX106', name: 'DIVYADHARSHINI K' },
  { rollNo: '25MX107', name: 'G SHREE NIVETHA' },
  { rollNo: '25MX108', name: 'GOBBIKA J M' },
  { rollNo: '25MX109', name: 'GOPINATH R G' },
  { rollNo: '25MX110', name: 'HARIKESAN D J' },
  { rollNo: '25MX111', name: 'JARJILA DENET J' },
  { rollNo: '25MX112', name: 'KAAVYA R' },
  { rollNo: '25MX113', name: 'KALEEL UR RAHMAN H' },
  { rollNo: '25MX114', name: 'KAVIN M' },
  { rollNo: '25MX115', name: 'KRISHNAPRIYA M S' },
  { rollNo: '25MX116', name: 'MIRUNA M V' },
  { rollNo: '25MX117', name: 'MOHANKUMAR P' },
  { rollNo: '25MX118', name: 'OVIYA S' },
  { rollNo: '25MX119', name: 'PON AKILESH P' },
  { rollNo: '25MX120', name: 'R SIBIDHARAN' },
  { rollNo: '25MX121', name: 'SATHISH M' },
  { rollNo: '25MX122', name: 'SHAARUKESH K R' },
  { rollNo: '25MX123', name: 'SRI MONIKA J' },
  { rollNo: '25MX124', name: 'SRINITHI J' },
  { rollNo: '25MX125', name: 'STEPHINA SMILY C' },
  { rollNo: '25MX126', name: 'SURYA KRISHNA S' },
  { rollNo: '25MX127', name: 'SWARNA RATHNA A' },
  { rollNo: '25MX128', name: 'SWEATHA A M' },
  { rollNo: '25MX129', name: 'THIRUPATHI B' },
  { rollNo: '25MX130', name: 'VISHAL KARTHIKEYAN P' },
  { rollNo: '25MX201', name: 'ANUVARSHINI K P' },
  { rollNo: '25MX202', name: 'ARJUN VISHWAS B' },
  { rollNo: '25MX203', name: 'BADHRINARAYANAN S K' },
  { rollNo: '25MX204', name: 'CHINNAYA K' },
  { rollNo: '25MX205', name: 'DEEPIKA RAJA LAKSHAYA G' },
  { rollNo: '25MX206', name: 'DEVIBALA N' },
  { rollNo: '25MX207', name: 'DHEEPTHI R R' },
  { rollNo: '25MX208', name: 'DINAKARAN T' },
  { rollNo: '25MX209', name: 'DIVAKAR A' },
  { rollNo: '25MX210', name: 'GAYATHRI S' },
  { rollNo: '25MX211', name: 'JOSHNA K' },
  { rollNo: '25MX212', name: 'KARTHEESVARAN S' },
  { rollNo: '25MX213', name: 'MOWLIDHARAN J' },
  { rollNo: '25MX214', name: 'NAGAKEERTHANAA N' },
  { rollNo: '25MX215', name: 'PREETHI S' },
  { rollNo: '25MX216', name: 'PRIYADHARSHINI S' },
  { rollNo: '25MX217', name: 'R G A SAKTHIVEL MALLAIAH' },
  { rollNo: '25MX218', name: 'REENA CAROLIN S' },
  { rollNo: '25MX219', name: 'SARAN K' },
  { rollNo: '25MX220', name: 'SARAVANAVEL P' },
  { rollNo: '25MX221', name: 'SHAIRAAJ V S' },
  { rollNo: '25MX222', name: 'SHANMUGA PRIYA S' },
  { rollNo: '25MX223', name: 'SHANMUGAPPRIYA K' },
  { rollNo: '25MX224', name: 'SRIRAM S S' },
  { rollNo: '25MX225', name: 'SRIRAM V' },
  { rollNo: '25MX226', name: 'SUDHARSANAN G' },
  { rollNo: '25MX227', name: 'SUDHERSON V' },
  { rollNo: '25MX228', name: 'SUPREETH K R' },
  { rollNo: '25MX229', name: 'SURYA L' },
  { rollNo: '25MX230', name: 'THAMIZHTHILAGA S D S' },
  { rollNo: '25MX231', name: 'VAISHNAVI S' },
  { rollNo: '25MX232', name: 'VISHALY S' },
  { rollNo: '25MX301', name: 'ABISHEK S' },
  { rollNo: '25MX303', name: 'AJAY VISHAL B' },
  { rollNo: '25MX304', name: 'ARAVINDH KANNAN M S' },
  { rollNo: '25MX305', name: 'BHUVISHA SRI PRIYA P' },
  { rollNo: '25MX306', name: 'CHITTESH' },
  { rollNo: '25MX307', name: 'DARUNYA SRI M' },
  { rollNo: '25MX308', name: 'DAYANANDA J' },
  { rollNo: '25MX309', name: 'DEEPA M' },
  { rollNo: '25MX310', name: 'DHAKSHANAMOORTHY S' },
  { rollNo: '25MX311', name: 'DINESH KUMAR' },
  { rollNo: '25MX312', name: 'S.DINESH KUMAR' },
  { rollNo: '25MX313', name: 'G.LALIT CHANDRAN' },
  { rollNo: '25MX314', name: 'HARI ANAND B' },
  { rollNo: '25MX315', name: 'INDUJA E' },
  { rollNo: '25MX316', name: 'JACKSON SOLOMON RAJ M' },
  { rollNo: '25MX317', name: 'JANANI T' },
  { rollNo: '25MX318', name: 'JEEVA SILVIYA J' },
  { rollNo: '25MX319', name: 'JESSICA.A' },
  { rollNo: '25MX320', name: 'JOSHNIE T' },
  { rollNo: '25MX321', name: 'KARTHICK K' },
  { rollNo: '25MX322', name: 'KASBIYA. M' },
  { rollNo: '25MX323', name: 'KEERTHANAA J' },
  { rollNo: '25MX324', name: 'KEVIN JOHNSON A A' },
  { rollNo: '25MX325', name: 'KIRSAAN F' },
  { rollNo: '25MX326', name: 'MEYAPPAN R' },
  { rollNo: '25MX327', name: 'MITHRA N' },
  { rollNo: '25MX328', name: 'MITHULESH N' },
  { rollNo: '25MX329', name: 'MOHANA PRIYA M' },
  { rollNo: '25MX330', name: 'MONISH P' },
  { rollNo: '25MX331', name: 'MUGUNDHAN KP' },
  { rollNo: '25MX332', name: 'MUTHU SAILAPPAN' },
  { rollNo: '25MX333', name: 'NAGA SRUTHI M' },
  { rollNo: '25MX334', name: 'NANDHITHASRI T' },
  { rollNo: '25MX335', name: 'NAVEEN PRANAB T' },
  { rollNo: '25MX336', name: 'NITHEESH MUTHU KRISHNAN C' },
  { rollNo: '25MX337', name: 'NITHYASHREE C' },
  { rollNo: '25MX338', name: 'POORANI R' },
  { rollNo: '25MX339', name: 'PRABHAKAR O S' },
  { rollNo: '25MX340', name: 'PURATCHIYAN' },
  { rollNo: '25MX341', name: 'RADHU DHARSAN K M' },
  { rollNo: '25MX342', name: 'ROHITHMAHESHWARAN K' },
  { rollNo: '25MX343', name: 'SABARISH P' },
  { rollNo: '25MX344', name: 'SATYA PRAMODH R' },
  { rollNo: '25MX345', name: 'SHRI SANJAY M' },
  { rollNo: '25MX346', name: 'SIDDARTH M R' },
  { rollNo: '25MX347', name: 'SIVAPRADEESH M' },
  { rollNo: '25MX348', name: 'S.S.SOBAN' },
  { rollNo: '25MX349', name: 'SOWMIYA' },
  { rollNo: '25MX350', name: 'SRIVIKASHNI S' },
  { rollNo: '25MX351', name: 'SURIYA G V' },
  { rollNo: '25MX352', name: 'TAMILINI S' },
  { rollNo: '25MX353', name: 'THRISHA R' },
  { rollNo: '25MX354', name: 'TINO BRITTY J' },
  { rollNo: '25MX355', name: 'VAISHALI S' },
  { rollNo: '25MX356', name: 'VIGNESH M' },
  { rollNo: '25MX357', name: 'VIJAYA SREE K' },
  { rollNo: '25MX358', name: 'VIKRAM SETHUPATHY S' },
  { rollNo: '25MX359', name: 'VISHNUVARDANI K S' },
  { rollNo: '25MX360', name: 'YASWANTH R T' },
  { rollNo: '25MX361', name: 'SANJANA M' },
  { rollNo: '25MX362', name: 'NARAYANASAMY' },
  { rollNo: '25MX363', name: 'THARUN S' }
];

const mentors = [
  {
    name: 'Dr N Geetha',
    email: 'geetha.mentor@psgtech.ac.in',
    rollPrefix: ['25MX1', '25MX2'],
    password: '25MXMENTOR'
  },
  {
    name: 'Ms Gayathri',
    email: 'gayathri.mentor@psgtech.ac.in',
    rollPrefix: ['25MX3'],
    password: '25MXMENTOR'
  }
];

const upsertOrganization = async () => {
  const existing = await Organization.findOne({ organizationId: ORGANIZATION_ID });
  if (existing) {
    existing.name = '25MXians';
    existing.status = 'active';
    await existing.save();
    return existing;
  }
  return Organization.create({
    organizationId: ORGANIZATION_ID,
    name: '25MXians',
    description: 'PSG Tech MCA 25MX batch',
    status: 'active'
  });
};

const upsertCourse = async ({ courseId, courseName, description, topics }) => {
  const existing = await Course.findOne({ courseId });
  if (existing) {
    existing.courseName = courseName;
    existing.description = description;
    existing.organizationId = ORGANIZATION_ID;
    existing.topics = topics || [];
    existing.status = 'active';
    await existing.save();
    return existing;
  }
  return Course.create({
    courseId,
    courseName,
    description,
    topics: topics || [],
    difficultyLevels: ['easy', 'medium', 'hard'],
    organizationId: ORGANIZATION_ID,
    status: 'active'
  });
};

const upsertTopic = async ({ topicId, topicName, courseId, description, order }) => {
  const existing = await Topic.findOne({ topicId });
  if (existing) {
    existing.topicName = topicName;
    existing.courseId = courseId;
    existing.description = description;
    existing.order = order;
    existing.levels = { easy: { problemCount: 1 }, medium: { problemCount: 1 }, hard: { problemCount: 1 } };
    existing.isActive = true;
    existing.updatedAt = new Date();
    await existing.save();
    return existing;
  }
  return Topic.create({
    topicId,
    topicName,
    courseId,
    description,
    order,
    levels: { easy: { problemCount: 1 }, medium: { problemCount: 1 }, hard: { problemCount: 1 } },
    mandatory: true,
    isActive: true
  });
};

const upsertLesson = async ({ lessonId, topicId, title, content, order }) => {
  const existing = await Lesson.findOne({ lessonId });
  if (existing) {
    existing.topicId = topicId;
    existing.title = title;
    existing.content = content;
    existing.order = order;
    existing.isActive = true;
    existing.updatedAt = new Date();
    await existing.save();
    return existing;
  }
  return Lesson.create({
    lessonId,
    topicId,
    title,
    contentType: 'markdown',
    content,
    order,
    isActive: true
  });
};

const upsertAssessment = async ({ assessmentId, courseId, name, description, topicsCovered, questions }) => {
  const existing = await Assessment.findOne({ assessmentId });
  if (existing) {
    existing.courseId = courseId;
    existing.name = name;
    existing.description = description;
    existing.topicsCovered = topicsCovered;
    existing.questions = questions;
    existing.type = 'MCQ';
    existing.updatedAt = new Date();
    existing.isActive = true;
    await existing.save();
    return existing;
  }
  return Assessment.create({
    assessmentId,
    courseId,
    type: 'MCQ',
    name,
    description,
    topicsCovered,
    questions,
    durationMinutes: 30,
    maxAttempts: 2,
    randomizeQuestions: true,
    shuffleOptions: true,
    isActive: true
  });
};

const upsertCodingProblem = async ({ problemId, courseId, topicId, title, description, difficulty, language, testCases }) => {
  const existing = await CodingProblem.findOne({ problemId });
  if (existing) {
    existing.courseId = courseId;
    existing.topicId = topicId;
    existing.title = title;
    existing.description = description;
    existing.difficulty = difficulty;
    existing.language = language;
    existing.testCases = testCases;
    existing.isActive = true;
    existing.updatedAt = new Date();
    await existing.save();
    return existing;
  }
  return CodingProblem.create({
    problemId,
    courseId,
    topicId,
    title,
    description,
    difficulty,
    language,
    testCases,
    isActive: true
  });
};

const upsertTopicProgress = async (payload) => {
  const existing = await TopicProgress.findOne({ userId: payload.userId, topicId: payload.topicId });
  if (existing) {
    Object.assign(existing, payload);
    await existing.save();
    return existing;
  }
  return TopicProgress.create(payload);
};

const buildLessons = (topic) => ([
  {
    lessonId: `${topic.topicId}_L1`,
    title: `${topic.topicName} - Concepts`,
    content: `# ${topic.topicName}\n\n- Key ideas and syntax rules\n- Common patterns and pitfalls\n\n**Example**\n\n\`\`\`\n// Example snippet for ${topic.topicName}\n\`\`\``,
    order: 1
  },
  {
    lessonId: `${topic.topicId}_L2`,
    title: `${topic.topicName} - Practice`,
    content: `# Practice: ${topic.topicName}\n\n- Try 2 small exercises\n- Validate output with sample inputs\n\n**Checkpoint**\n\nExplain the main concept in your own words.`,
    order: 2
  }
]);

const buildMcqQuestions = (topic) => {
  const base = topic.topicName;
  return Array.from({ length: 8 }).map((_, index) => ({
    questionId: `${topic.topicId}_Q${index + 1}`,
    questionText: `(${base}) Q${index + 1}: Choose the correct statement.`,
    options: [
      `Correct statement about ${base}`,
      `Incorrect statement about ${base}`,
      `Partially correct statement about ${base}`,
      `Unrelated statement about ${base}`
    ],
    correctAnswer: 0,
    topicId: topic.topicId,
    points: 1
  }));
};

const buildCodingProblems = (topic, language) => ([
  {
    problemId: `${topic.topicId}_E_01`,
    title: `${topic.topicName}: Sum Two Numbers`,
    description: 'Read two integers and print their sum.',
    difficulty: 'easy',
    language,
    testCases: [
      { input: '2 3', output: '5', isHidden: false, points: 1 },
      { input: '10 15', output: '25', isHidden: true, points: 1 }
    ]
  },
  {
    problemId: `${topic.topicId}_M_01`,
    title: `${topic.topicName}: Count Vowels`,
    description: 'Read a string and output the number of vowels.',
    difficulty: 'medium',
    language,
    testCases: [
      { input: 'hello', output: '2', isHidden: false, points: 1 },
      { input: 'education', output: '5', isHidden: true, points: 1 }
    ]
  },
  {
    problemId: `${topic.topicId}_H_01`,
    title: `${topic.topicName}: Palindrome Check`,
    description: 'Read a string and output YES if it is a palindrome, otherwise NO.',
    difficulty: 'hard',
    language,
    testCases: [
      { input: 'madam', output: 'YES', isHidden: false, points: 1 },
      { input: 'logic', output: 'NO', isHidden: true, points: 1 }
    ]
  }
]);

const upsertUser = async ({ email, name, role, organizationId, password, college, department, year, groups, enrolledCourses }) => {
  const existing = await User.findOne({ email });
  if (existing) {
    existing.name = name;
    existing.role = role;
    existing.organizationId = organizationId;
    existing.college = college;
    existing.department = department;
    existing.year = year;
    existing.groups = groups || [];
    existing.enrolledCourses = enrolledCourses || [];
    existing.status = 'active';
    if (password) {
      existing.passwordHash = password;
      existing.authProvider = 'local';
    }
    await existing.save();
    return existing;
  }

  const user = new User({
    email,
    name,
    role,
    organizationId,
    passwordHash: password,
    authProvider: 'local',
    status: 'active',
    college,
    department,
    year,
    groups,
    enrolledCourses
  });
  await user.save();
  return user;
};

const upsertGroup = async ({ groupId, groupName, assignedCourse, mentorId, students, createdBy }) => {
  const existing = await Group.findOne({ groupId });
  if (existing) {
    existing.groupName = groupName;
    existing.assignedCourse = assignedCourse;
    existing.mentorId = mentorId;
    existing.students = students;
    existing.createdBy = createdBy;
    existing.updatedAt = new Date();
    await existing.save();
    return existing;
  }
  return Group.create({
    groupId,
    groupName,
    assignedCourse,
    mentorId,
    students,
    createdBy
  });
};

const run = async () => {
  try {
    await mongoose.connect(MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });

    await upsertOrganization();
    const courseTopicMap = new Map();
    for (const courseDef of COURSE_DEFS) {
      const topicIds = TOPIC_DEFS.filter((topic) => topic.courseId === courseDef.courseId).map((topic) => topic.topicId);
      await upsertCourse({
        courseId: courseDef.courseId,
        courseName: courseDef.courseName,
        description: courseDef.description,
        topics: topicIds
      });
      courseTopicMap.set(courseDef.courseId, topicIds);
    }

    const admin = await upsertUser({
      email: 'admin25mx@psgtech.ac.in',
      name: '25MX Admin',
      role: 'admin',
      organizationId: ORGANIZATION_ID,
      password: 'ADMIN25MX',
      college: 'PSG Tech',
      department: 'MCA',
      year: 1,
      enrolledCourses: COURSE_IDS
    });

    const mentorMap = new Map();
    for (const mentor of mentors) {
      const mentorUser = await upsertUser({
        email: mentor.email,
        name: mentor.name,
        role: 'mentor',
        organizationId: ORGANIZATION_ID,
        password: mentor.password,
        college: 'PSG Tech',
        department: 'MCA',
        year: 1,
        groups: [],
        enrolledCourses: COURSE_IDS
      });
      mentorMap.set(mentor.name, mentorUser.userId);
    }

    const groupStudents = {
      GROUP_25MX1: [],
      GROUP_25MX2: [],
      GROUP_25MX3: []
    };
    const sampleStudentMap = new Map();

    for (const student of students) {
      const rollNo = student.rollNo.toUpperCase();
      const groupKey = rollNo.startsWith('25MX1')
        ? 'GROUP_25MX1'
        : rollNo.startsWith('25MX2')
          ? 'GROUP_25MX2'
          : 'GROUP_25MX3';

      const saved = await upsertUser({
        email: `${rollNo.toLowerCase()}@psgtech.ac.in`,
        name: student.name,
        role: 'student',
        organizationId: ORGANIZATION_ID,
        password: rollNo,
        college: 'PSG Tech',
        department: 'MCA',
        year: 1,
        groups: [groupKey],
        enrolledCourses: COURSE_IDS
      });

      groupStudents[groupKey].push(saved.userId);
      if (SAMPLE_STUDENT_ROLLS.includes(rollNo)) {
        sampleStudentMap.set(rollNo, saved.userId);
      }
    }

    const geethaId = mentorMap.get('Dr N Geetha');
    const gayathriId = mentorMap.get('Ms Gayathri');

    const groupDefs = [
      {
        groupId: 'GROUP_25MX1',
        groupName: '25MX1 Batch',
        mentorId: geethaId,
        students: groupStudents.GROUP_25MX1
      },
      {
        groupId: 'GROUP_25MX2',
        groupName: '25MX2 Batch',
        mentorId: geethaId,
        students: groupStudents.GROUP_25MX2
      },
      {
        groupId: 'GROUP_25MX3',
        groupName: '25MX3 Batch',
        mentorId: gayathriId,
        students: groupStudents.GROUP_25MX3
      }
    ];

    for (const group of groupDefs) {
      await upsertGroup({
        ...group,
        assignedCourse: 'JAVA',
        createdBy: admin.userId
      });
    }

    await upsertUser({
      email: 'geetha.mentor@psgtech.ac.in',
      name: 'Dr N Geetha',
      role: 'mentor',
      organizationId: ORGANIZATION_ID,
      password: '25MXMENTOR',
      college: 'PSG Tech',
      department: 'MCA',
      year: 1,
      groups: ['GROUP_25MX1', 'GROUP_25MX2'],
      enrolledCourses: COURSE_IDS
    });

    await upsertUser({
      email: 'gayathri.mentor@psgtech.ac.in',
      name: 'Ms Gayathri',
      role: 'mentor',
      organizationId: ORGANIZATION_ID,
      password: '25MXMENTOR',
      college: 'PSG Tech',
      department: 'MCA',
      year: 1,
      groups: ['GROUP_25MX3'],
      enrolledCourses: COURSE_IDS
    });

    const topicRecords = new Map();
    for (const topic of TOPIC_DEFS) {
      const savedTopic = await upsertTopic(topic);
      topicRecords.set(topic.topicId, savedTopic);

      const lessons = buildLessons(topic);
      for (const lesson of lessons) {
        await upsertLesson({
          lessonId: lesson.lessonId,
          topicId: topic.topicId,
          title: lesson.title,
          content: lesson.content,
          order: lesson.order
        });
      }

      const assessment = await upsertAssessment({
        assessmentId: `${topic.topicId}_MCQ`,
        courseId: topic.courseId,
        name: `${topic.topicName} MCQ`,
        description: `Assessment for ${topic.topicName}.`,
        topicsCovered: [topic.topicId],
        questions: buildMcqQuestions(topic)
      });

      const language = COURSE_DEFS.find((courseDef) => courseDef.courseId === topic.courseId)?.language || 'C';
      const problems = buildCodingProblems(topic, language);
      const problemDocs = [];
      for (const problem of problems) {
        const created = await upsertCodingProblem({
          problemId: problem.problemId,
          courseId: topic.courseId,
          topicId: topic.topicId,
          title: problem.title,
          description: problem.description,
          difficulty: problem.difficulty,
          language: problem.language,
          testCases: problem.testCases
        });
        problemDocs.push(created);
      }

      savedTopic.assessmentId = assessment._id;
      savedTopic.codingProblemIds = problemDocs.map((problemDoc) => problemDoc._id);
      savedTopic.updatedAt = new Date();
      await savedTopic.save();
    }

    const topicList = TOPIC_DEFS.map((topic) => topic.topicId);
    const sampleStudentIds = Array.from(sampleStudentMap.entries());
    for (let studentIndex = 0; studentIndex < sampleStudentIds.length; studentIndex += 1) {
      const [rollNo, userId] = sampleStudentIds[studentIndex];
      for (let topicIndex = 0; topicIndex < topicList.length; topicIndex += 1) {
        const topicId = topicList[topicIndex];
        const topicDef = TOPIC_DEFS.find((topic) => topic.topicId === topicId);
        const progressFactor = ((topicIndex + 1) / topicList.length) * (studentIndex + 1) * 0.25;
        const easySolved = progressFactor > 0.2 ? 1 : 0;
        const mediumSolved = progressFactor > 0.4 ? 1 : 0;
        const hardSolved = progressFactor > 0.6 ? 1 : 0;
        await upsertTopicProgress({
          userId,
          topicId,
          courseId: topicDef.courseId,
          currentScore: Math.min(1, 0.2 + progressFactor),
          mcqScore: Math.min(1, 0.1 + progressFactor),
          easyProblemsSolved: easySolved,
          mediumProblemsSolved: mediumSolved,
          hardProblemsSolved: hardSolved,
          totalEasyProblems: 1,
          totalMediumProblems: 1,
          totalHardProblems: 1,
          hardProblemsTotal: 1
        });
      }
    }

    console.log('Seed complete: 25MX org, Java + C courses, mentors, students, groups, topics, lessons, assessments, coding problems, sample progress.');
    console.log('Admin login: admin25mx@psgtech.ac.in / ADMIN25MX');
    console.log('Mentor logins: geetha.mentor@psgtech.ac.in / 25MXMENTOR, gayathri.mentor@psgtech.ac.in / 25MXMENTOR');
    for (const rollNo of SAMPLE_STUDENT_ROLLS) {
      console.log(`Sample student login: ${rollNo.toLowerCase()}@psgtech.ac.in / ${rollNo}`);
    }
    console.log('Student passwords are their roll numbers (uppercase).');

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Seed failed:', error.message);
    process.exit(1);
  }
};

run();
