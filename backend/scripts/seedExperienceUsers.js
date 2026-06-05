const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const User = require('../models/User');
const Organization = require('../models/Organization');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/thinkinlogic';

const seedOrganization = async () => {
  const organizationId = 'ORG_EXPERIENCE';
  const org = await Organization.findOne({ organizationId });
  if (org) {
    return org;
  }
  return Organization.create({
    organizationId,
    name: 'ThinkInLogic Experience Org',
    description: 'Organization for experience and edit phase users.',
    status: 'active'
  });
};

const upsertUser = async ({ email, name, role, organizationId, password }) => {
  const existing = await User.findOne({ email });
  if (existing) {
    existing.name = name;
    existing.role = role;
    existing.organizationId = organizationId;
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
    status: 'active'
  });
  await user.save();
  return user;
};

const run = async () => {
  try {
    await mongoose.connect(MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });

    const org = await seedOrganization();

    const users = [
      {
        email: 'admin.experience@thinkinlogic.local',
        name: 'Experience Admin',
        role: 'admin',
        password: 'Admin@2026'
      },
      {
        email: 'student.one@thinkinlogic.local',
        name: 'Test Student One',
        role: 'student',
        password: 'Student@2026'
      },
      {
        email: 'student.two@thinkinlogic.local',
        name: 'Test Student Two',
        role: 'student',
        password: 'Student@2026'
      }
    ];

    const created = [];
    for (const user of users) {
      const saved = await upsertUser({
        ...user,
        organizationId: org.organizationId
      });
      created.push(saved);
    }

    console.log('Seed complete. Use these credentials to login:');
    console.table(
      users.map((user) => ({
        role: user.role,
        email: user.email,
        password: user.password,
        organizationId: org.organizationId
      }))
    );

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Seed failed:', error.message);
    process.exit(1);
  }
};

run();
