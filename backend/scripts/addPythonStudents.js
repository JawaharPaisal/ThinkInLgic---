/**
 * Add or update Python-module students (same org + PYTHON course as seedPythonCourse.js).
 * Run from backend folder: node scripts/addPythonStudents.js
 * Requires ORG_PY + PYTHON course (run seedPythonCourse.js once if missing).
 */
const path = require('path');
const mongoose = require('mongoose');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const User = require('../models/User');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/thinkinlogic';

const ORG_ID = 'ORG_PY';
const COURSE_ID = 'PYTHON';

const STUDENTS = [
  { email: 'srividhya@gmail.com', name: 'Srividhya', password: 'srividhya' },
  { email: 'praveen@gmail.com', name: 'Praveen', password: 'praveen' },
  { email: 'surya@gmail.com', name: 'Surya', password: 'surya' },
];

const upsertStudent = async ({ email, name, password }) => {
  const existing = await User.findOne({ email });
  if (existing) {
    existing.name = name;
    existing.organizationId = ORG_ID;
    existing.college = 'PSG Tech';
    existing.department = 'MCA';
    existing.year = 1;
    existing.enrolledCourses = [COURSE_ID];
    existing.mustChangePassword = true;
    existing.status = 'active';
    existing.role = 'student';
    if (password) {
      existing.passwordHash = password;
      existing.authProvider = 'local';
    }
    await existing.save();
    return { email, action: 'updated' };
  }
  await User.create({
    email,
    name,
    passwordHash: password,
    authProvider: 'local',
    role: 'student',
    organizationId: ORG_ID,
    college: 'PSG Tech',
    department: 'MCA',
    year: 1,
    enrolledCourses: [COURSE_ID],
    mustChangePassword: true,
    status: 'active',
  });
  return { email, action: 'created' };
};

const run = async () => {
  try {
    await mongoose.connect(MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    const results = [];
    for (const s of STUDENTS) {
      results.push(await upsertStudent(s));
    }

    console.log('Done. PYTHON course + ORG_PY assigned.');
    console.table(
      STUDENTS.map((s, i) => ({
        email: s.email,
        password: s.password,
        name: s.name,
        action: results[i].action,
      }))
    );
    console.log('Users must change password on first login if mustChangePassword is enforced.');

    await mongoose.disconnect();
    process.exit(0);
  } catch (e) {
    console.error(e);
    process.exit(1);
  }
};

run();
