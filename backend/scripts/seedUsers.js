const mongoose = require('mongoose');
require('dotenv').config();

const User = require('../models/User');
const Organization = require('../models/Organization');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/thinkinlogic';

const seedOrganization = async () => {
  const organizationId = 'ORG_DEMO';
  const org = await Organization.findOne({ organizationId });
  if (org) {
    return org;
  }
  return Organization.create({
    organizationId,
    name: 'ThinkInLogic Demo Org',
    description: 'Default organization for seeded users.',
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
        email: 'admin@thinkinlogic.local',
        name: 'Demo Admin',
        role: 'admin',
        password: 'Admin@1234'
      },
      {
        email: 'mentor@thinkinlogic.local',
        name: 'Demo Mentor',
        role: 'mentor',
        password: 'Mentor@1234'
      },
      {
        email: 'student@thinkinlogic.local',
        name: 'Demo Student',
        role: 'student',
        password: 'Student@1234'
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
